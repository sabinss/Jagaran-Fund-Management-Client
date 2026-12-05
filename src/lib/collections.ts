/**
 * Monthly collection: the data shapes, money maths and draft validation behind
 * the treasurer's collection sheet. Pure functions only (no React, no fetch) so
 * the rules are easy to read and to test.
 *
 * All arithmetic is done in integer paisa. Amounts only become strings again
 * when they are shown or sent to the API, so floating-point error can never
 * reach the ledger.
 */

// ── API shapes ───────────────────────────────────────────────────────

export type PaymentStatus = "POSTED" | "REVERSED";

export interface SheetLoan {
  id: string;
  principalAmount: string;
  /** Annual rate in percent. */
  interestRate: string;
  /** Principal still owed. */
  outstandingBalance: string;
  /** Interest due this month: balance x rate / 12, rounded to 2 places. */
  expectedInterest: string;
  interestRecordedThisPeriod: boolean;
}

export interface SheetMember {
  id: string;
  memberNumber: number;
  fullName: string;
  deposit: PaymentStatus | null;
  contribution: PaymentStatus | null;
  outstandingFines: string;
  loans: SheetLoan[];
}

export interface Sheet {
  period: string;
  members: SheetMember[];
}

export interface BatchEntry {
  memberId: string;
  deposit?: string;
  kosh?: string;
  fine?: { amount: string; reason: string };
  interestPayment?: { loanId: string; amount: string };
  loanRepayment?: { loanId: string; principalAmount: string; interestAmount: string };
}

export interface BatchResponse {
  period: string;
  transactionDate: string;
  membersProcessed: number;
  totalTransactions: number;
  members: Array<{ memberId: string; memberName: string; transactions: string[] }>;
  errors: BatchError[];
}

export interface BatchError {
  memberId: string;
  type: string;
  message: string;
}

/** The API accepts at most this many members per request. */
export const BATCH_LIMIT = 50;

// ── Drafts ───────────────────────────────────────────────────────────

/** What the treasurer has typed for one member. Amounts stay as text. */
export interface RowDraft {
  deposit: string;
  kosh: string;
  fine: string;
  interest: string;
  principal: string;
  /** Which loan the interest/principal belong to (only matters with several loans). */
  loanId: string;
}

export type Drafts = Record<string, RowDraft>;

export interface Standards {
  deposit: string;
  kosh: string;
  fineReason: string;
}

/** Group defaults from the product brief; the treasurer can change them. */
export const DEFAULT_STANDARDS: Standards = {
  deposit: "500",
  kosh: "20",
  fineReason: "Absent from meeting",
};

export type AmountField = "deposit" | "kosh" | "fine" | "interest" | "principal";

const FIELD_LABEL: Record<AmountField, string> = {
  deposit: "Deposit",
  kosh: "Contribution",
  fine: "Fine",
  interest: "Loan interest",
  principal: "Loan principal",
};

export function emptyDraft(): RowDraft {
  return { deposit: "", kosh: "", fine: "", interest: "", principal: "", loanId: "" };
}

// ── Money (integer paisa) ────────────────────────────────────────────

const AMOUNT_RE = /^\d+(\.\d{1,2})?$/;

/** "500" -> 50000, "12.5" -> 1250, "" -> 0, anything else -> null. */
export function toPaisa(text: string): number | null {
  const value = text.trim();
  if (value === "") return 0;
  if (!AMOUNT_RE.test(value)) return null;
  const [whole = "0", fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** 50000 -> "500.00" (the format the API expects). */
export function paisaToAmount(paisa: number): string {
  const whole = Math.floor(Math.abs(paisa) / 100);
  const fraction = String(Math.abs(paisa) % 100).padStart(2, "0");
  return `${paisa < 0 ? "-" : ""}${whole}.${fraction}`;
}

// ── Row maths ────────────────────────────────────────────────────────

export interface RowCalc {
  /** Paisa; 0 when blank or invalid. */
  deposit: number;
  kosh: number;
  fine: number;
  interest: number;
  principal: number;
  /** Cash taken from this member. */
  total: number;
  /** True when at least one amount is greater than zero. */
  hasAny: boolean;
  /** Fields whose text isn't a valid amount. */
  invalid: AmountField[];
}

const FIELDS: AmountField[] = ["deposit", "kosh", "fine", "interest", "principal"];

export function calcRow(draft: RowDraft | undefined): RowCalc {
  const d = draft ?? emptyDraft();
  const invalid: AmountField[] = [];
  const parsed = {} as Record<AmountField, number>;
  for (const field of FIELDS) {
    const value = toPaisa(d[field]);
    if (value === null) invalid.push(field);
    parsed[field] = value ?? 0;
  }
  const total = FIELDS.reduce((sum, f) => sum + parsed[f], 0);
  return { ...parsed, total, hasAny: total > 0, invalid };
}

/** The loan a row's interest/principal apply to. */
export function selectedLoan(member: SheetMember, draft: RowDraft | undefined): SheetLoan | undefined {
  return member.loans.find((l) => l.id === draft?.loanId) ?? member.loans[0];
}

/** Fill in the usual amounts for a member who paid: standard deposit and contribution, plus interest due. */
export function markPaid(member: SheetMember, existing: RowDraft | undefined, standards: Standards): RowDraft {
  const draft = { ...(existing ?? emptyDraft()) };
  if (!member.deposit) draft.deposit = standards.deposit;
  if (!member.contribution) draft.kosh = standards.kosh;
  const loan = selectedLoan(member, draft);
  if (loan) {
    draft.loanId = loan.id;
    if (!loan.interestRecordedThisPeriod && toPaisa(loan.expectedInterest)) {
      draft.interest = loan.expectedInterest;
    }
  }
  return draft;
}

/**
 * Drop anything that no longer makes sense against a fresh sheet: members that
 * left, payments that have since been recorded, loans that were repaid.
 */
export function sanitizeDrafts(sheet: Sheet, drafts: Drafts): Drafts {
  const byId = new Map(sheet.members.map((m) => [m.id, m]));
  const out: Drafts = {};
  for (const [id, draft] of Object.entries(drafts)) {
    const member = byId.get(id);
    if (!member) continue;
    const next = { ...emptyDraft(), ...draft };
    if (member.deposit) next.deposit = "";
    if (member.contribution) next.kosh = "";
    if (member.loans.length === 0) {
      next.interest = "";
      next.principal = "";
      next.loanId = "";
    } else if (!member.loans.some((l) => l.id === next.loanId)) {
      next.loanId = member.loans[0]!.id;
    }
    if (calcRow(next).hasAny || next.interest || next.principal) out[id] = next;
  }
  return out;
}

// ── Validation ───────────────────────────────────────────────────────

export type Severity = "error" | "warning";

export interface Issue {
  /** Absent for problems with the whole batch (date, cash count). */
  memberId?: string;
  severity: Severity;
  message: string;
}

export interface DraftContext {
  period: string;
  transactionDate: string;
  standards: Standards;
}

function money(paisa: number): string {
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(paisa / 100)}`;
}

export { money as formatPaisa };

/** Everything that looks wrong or suspicious on one member's row. */
export function validateRow(
  member: SheetMember,
  draft: RowDraft | undefined,
  ctx: DraftContext,
): Issue[] {
  const row = calcRow(draft);
  const issues: Issue[] = [];
  const add = (severity: Severity, message: string) =>
    issues.push({ memberId: member.id, severity, message });

  for (const field of row.invalid) {
    add(
      "error",
      `${FIELD_LABEL[field]} "${draft?.[field] ?? ""}" isn't a valid amount. Use a number like 500 or 500.25.`,
    );
  }

  if (row.deposit > 0 && member.deposit) {
    add("error", `The ${ctx.period} deposit is already ${member.deposit === "REVERSED" ? "recorded (then reversed)" : "recorded"}.`);
  }
  if (row.kosh > 0 && member.contribution) {
    add("error", `The ${ctx.period} contribution is already ${member.contribution === "REVERSED" ? "recorded (then reversed)" : "recorded"}.`);
  }

  const loan = selectedLoan(member, draft);
  if ((row.interest > 0 || row.principal > 0) && !loan) {
    add("error", "Loan amounts entered, but this member has no active loan.");
  }

  if (loan) {
    const owed = toPaisa(loan.outstandingBalance) ?? 0;
    const expected = toPaisa(loan.expectedInterest) ?? 0;

    if (row.principal > owed) {
      add("error", `Principal ${money(row.principal)} is more than the ${money(owed)} still owed.`);
    }

    if (
      row.hasAny &&
      row.interest === 0 &&
      !row.invalid.includes("interest") &&
      !loan.interestRecordedThisPeriod &&
      expected > 0
    ) {
      add("warning", `Loan interest missing: ${money(expected)} is due this month.`);
    }
    if (row.interest > 0 && loan.interestRecordedThisPeriod) {
      add("warning", `Interest for this loan is already recorded for ${ctx.period}. Entering it again counts it twice.`);
    }
    if (row.interest > 0 && expected > 0 && row.interest !== expected) {
      add(
        "warning",
        `Interest ${money(row.interest)} differs from the ${money(expected)} due (balance × ${loan.interestRate}% ÷ 12).`,
      );
    }
  }

  if (row.hasAny) {
    const stdDeposit = toPaisa(ctx.standards.deposit) ?? 0;
    const stdKosh = toPaisa(ctx.standards.kosh) ?? 0;

    // An invalid amount is already reported as an error; don't also call it missing.
    if (row.deposit === 0 && !member.deposit && !row.invalid.includes("deposit")) {
      add("warning", "No deposit entered.");
    }
    if (row.kosh === 0 && !member.contribution && !row.invalid.includes("kosh")) {
      add("warning", "No contribution entered.");
    }
    if (row.deposit > 0 && stdDeposit > 0 && row.deposit !== stdDeposit) {
      add("warning", `Deposit ${money(row.deposit)} differs from the standard ${money(stdDeposit)}.`);
    }
    if (row.kosh > 0 && stdKosh > 0 && row.kosh !== stdKosh) {
      add("warning", `Contribution ${money(row.kosh)} differs from the standard ${money(stdKosh)}.`);
    }
  }

  return issues;
}

/** Checks that concern the whole batch rather than one member. */
export function validateBatch(drafts: Drafts, sheet: Sheet, ctx: DraftContext): Issue[] {
  const issues: Issue[] = [];

  if (!/^\d{4}-\d{2}-\d{2}$/.test(ctx.transactionDate)) {
    issues.push({ severity: "error", message: "Choose the meeting date." });
  } else if (!ctx.transactionDate.startsWith(ctx.period)) {
    issues.push({
      severity: "warning",
      message: `The meeting date ${ctx.transactionDate} is outside ${ctx.period}.`,
    });
  }

  const anyFine = sheet.members.some((m) => calcRow(drafts[m.id]).fine > 0);
  if (anyFine && ctx.standards.fineReason.trim() === "") {
    issues.push({ severity: "error", message: "Enter a reason for the fines." });
  }
  return issues;
}

export function validateDraft(sheet: Sheet, drafts: Drafts, ctx: DraftContext): Issue[] {
  const issues = validateBatch(drafts, sheet, ctx);
  for (const member of sheet.members) {
    const draft = drafts[member.id];
    if (!draft) continue;
    issues.push(...validateRow(member, draft, ctx));
  }
  return issues;
}

/** Compares the cash the treasurer counted against what the sheet adds up to. */
export function checkCash(counted: string, expectedTotal: number): Issue | null {
  if (counted.trim() === "") return null;
  const value = toPaisa(counted);
  if (value === null) {
    return { severity: "error", message: `Cash counted "${counted}" isn't a valid amount.` };
  }
  if (value === expectedTotal) return null;
  const diff = value - expectedTotal;
  return {
    severity: "error",
    message: `Cash counted (${money(value)}) is ${money(Math.abs(diff))} ${diff < 0 ? "short of" : "more than"} the ${money(expectedTotal)} entered.`,
  };
}

// ── Totals and posting ───────────────────────────────────────────────

export interface Totals {
  members: number;
  deposit: number;
  kosh: number;
  fine: number;
  interest: number;
  principal: number;
  total: number;
}

export function sumDrafts(sheet: Sheet, drafts: Drafts): Totals {
  const totals: Totals = { members: 0, deposit: 0, kosh: 0, fine: 0, interest: 0, principal: 0, total: 0 };
  for (const member of sheet.members) {
    const row = calcRow(drafts[member.id]);
    if (!row.hasAny) continue;
    totals.members += 1;
    totals.deposit += row.deposit;
    totals.kosh += row.kosh;
    totals.fine += row.fine;
    totals.interest += row.interest;
    totals.principal += row.principal;
    totals.total += row.total;
  }
  return totals;
}

/**
 * Turn the draft into API entries. Interest with no principal goes as an
 * interest-only payment; any principal makes it a loan repayment (which takes
 * the interest alongside).
 */
export function toBatchEntries(sheet: Sheet, drafts: Drafts, standards: Standards): BatchEntry[] {
  const entries: BatchEntry[] = [];
  for (const member of sheet.members) {
    const draft = drafts[member.id];
    const row = calcRow(draft);
    if (!row.hasAny || row.invalid.length > 0) continue;

    const entry: BatchEntry = { memberId: member.id };
    if (row.deposit > 0 && !member.deposit) entry.deposit = paisaToAmount(row.deposit);
    if (row.kosh > 0 && !member.contribution) entry.kosh = paisaToAmount(row.kosh);
    if (row.fine > 0) entry.fine = { amount: paisaToAmount(row.fine), reason: standards.fineReason.trim() };

    const loan = selectedLoan(member, draft);
    if (loan && row.principal > 0) {
      entry.loanRepayment = {
        loanId: loan.id,
        principalAmount: paisaToAmount(row.principal),
        interestAmount: paisaToAmount(row.interest),
      };
    } else if (loan && row.interest > 0) {
      entry.interestPayment = { loanId: loan.id, amount: paisaToAmount(row.interest) };
    }

    if (Object.keys(entry).length > 1) entries.push(entry);
  }
  return entries;
}

/** How many ledger transactions the entries will create (a fine posts twice: charged, then collected). */
export function countTransactions(entries: BatchEntry[]): number {
  return entries.reduce(
    (n, e) =>
      n +
      (e.deposit ? 1 : 0) +
      (e.kosh ? 1 : 0) +
      (e.fine ? 2 : 0) +
      (e.interestPayment ? 1 : 0) +
      (e.loanRepayment ? 1 : 0),
    0,
  );
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// ── Saved drafts (browser only) ──────────────────────────────────────

const DRAFT_KEY = (period: string) => `kosh:collection-draft:v1:${period}`;
const STANDARDS_KEY = "kosh:collection-standards:v1";

export interface SavedWork {
  drafts: Drafts;
  standards: Standards | null;
}

/** Amounts are keyed by member id only; no names or contact details are stored. */
export function readSaved(period: string): SavedWork {
  try {
    const drafts = JSON.parse(localStorage.getItem(DRAFT_KEY(period)) ?? "{}") as Drafts;
    const standards = JSON.parse(localStorage.getItem(STANDARDS_KEY) ?? "null") as Standards | null;
    return {
      drafts: drafts && typeof drafts === "object" ? drafts : {},
      standards: standards && typeof standards.deposit === "string" ? { ...DEFAULT_STANDARDS, ...standards } : null,
    };
  } catch {
    return { drafts: {}, standards: null };
  }
}

export function writeSaved(period: string, drafts: Drafts, standards: Standards): void {
  try {
    if (Object.keys(drafts).length === 0) localStorage.removeItem(DRAFT_KEY(period));
    else localStorage.setItem(DRAFT_KEY(period), JSON.stringify(drafts));
    localStorage.setItem(STANDARDS_KEY, JSON.stringify(standards));
  } catch {
    // Storage full or blocked: the draft just won't survive a reload.
  }
}

export function clearSaved(period: string): void {
  try {
    localStorage.removeItem(DRAFT_KEY(period));
  } catch {
    // ignore
  }
}

// ── Dates ────────────────────────────────────────────────────────────

/** Today as YYYY-MM-DD in the user's own timezone (toISOString would shift it to UTC). */
export function todayLocal(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}
