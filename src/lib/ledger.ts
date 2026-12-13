/**
 * Turns the raw double-entry lines returned by
 * GET /accounting/members/:memberId/ledger into one row per transaction.
 *
 * The API returns every journal line tagged to the member, so a single
 * deposit arrives as two lines (Cash debit + Member Deposits credit). Showing
 * those as-is reads like duplicates, so each transaction is collapsed to the
 * line that describes what the member actually did, and the cash side is
 * dropped. This module has no imports so it can be exercised without a bundler.
 */

/** One journal line, as serialised by the server (Decimals arrive as strings). */
export interface LedgerLine {
  transactionId: string;
  transactionDate: string;
  description: string;
  debitAmount: string;
  creditAmount: string;
  accountCode: string;
  accountName: string;
}

export type LedgerKind =
  | "savings"
  | "kosh"
  | "interest"
  | "loan"
  | "fine_charged"
  | "fine_paid"
  | "other";

export type LedgerFilter = "all" | "savings" | "kosh" | "loans" | "fines";

export interface LedgerRow {
  id: string;
  /** ISO date string of the transaction. */
  date: string;
  description: string;
  accountCode: string;
  accountName: string;
  kind: LedgerKind;
  /** Human label, e.g. "Principal repaid". */
  label: string;
  /** Raw double-entry debit and credit amounts in rupees. */
  debit: number;
  credit: number;
  /** Running balance for this row's ledger category (e.g. remaining loan principal or cumulative savings). */
  runningBalance: number | null;
  balanceSide: "Dr" | "Cr" | null;
  /**
   * Signed amount in rupees. Positive is the natural direction for the kind
   * (a deposit made, interest paid, a fine charged). Negative is money going
   * back out, or a reversal.
   */
  amount: number;
  reversal: boolean;
  /** Only for loan rows: whether this touches a repayment or a disbursement. */
  loanSide: "repayment" | "disbursement" | null;
}

export interface LedgerTotals {
  savings: number;
  kosh: number;
  interest: number;
  principalRepaid: number;
  loansTaken: number;
  finesPaid: number;
}

/**
 * Chart-of-accounts codes (server/src/modules/accounting/domain/accounts.ts).
 * Order is priority: when a transaction touches several of these, the first
 * match describes it. Fine charges post to both Fine Receivables (1200) and
 * Fine Income (3003), so 3003 must win to label that row "Fine charged".
 * Cash accounts (1001, 1002) are deliberately absent: they are the other side
 * of every entry and carry no information for the member.
 */
const PRIMARY_ACCOUNTS: ReadonlyArray<readonly [string, LedgerKind]> = [
  ["2001", "savings"],
  ["3002", "kosh"],
  ["3001", "interest"],
  ["1100", "loan"],
  ["3003", "fine_charged"],
  ["1200", "fine_paid"],
];

/** Display order for rows that share a date: the order a meeting posts them. */
const SAME_DAY_ORDER: Record<LedgerKind, number> = {
  savings: 0,
  kosh: 1,
  fine_charged: 2,
  fine_paid: 3,
  interest: 4,
  loan: 5,
  other: 6,
};

const REVERSAL_PREFIX = "REVERSAL:";

/** Work in whole paisa so sums never drift the way floating rupees do. */
function toPaisa(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function describe(
  kind: LedgerKind,
  net: number,
  reversal: boolean,
): { label: string; loanSide: LedgerRow["loanSide"] } {
  switch (kind) {
    case "savings":
      if (reversal) {
        return {
          label: net < 0 ? "Deposit reversed" : "Withdrawal reversed",
          loanSide: null,
        };
      }
      return { label: net >= 0 ? "Deposit" : "Withdrawal", loanSide: null };
    case "kosh":
      return { label: reversal ? "Kosh reversed" : "Kosh", loanSide: null };
    case "interest":
      return {
        label: reversal ? "Interest reversed" : "Interest paid",
        loanSide: null,
      };
    case "loan": {
      // A repayment credits Loan Receivables and a disbursement debits it. A
      // reversal flips the sign, so the sign test flips with it.
      const repayment = reversal ? net < 0 : net >= 0;
      const loanSide = repayment ? "repayment" : "disbursement";
      if (reversal) {
        return {
          label: repayment ? "Repayment reversed" : "Disbursement reversed",
          loanSide,
        };
      }
      return {
        label: repayment ? "Principal repaid" : "Loan disbursed",
        loanSide,
      };
    }
    case "fine_charged":
      return {
        label: reversal ? "Fine reversed" : "Fine charged",
        loanSide: null,
      };
    case "fine_paid":
      return {
        label: reversal ? "Fine payment reversed" : "Fine paid",
        loanSide: null,
      };
    default:
      return { label: reversal ? "Reversal" : "Other entry", loanSide: null };
  }
}

/** Collapse journal lines to one row per transaction, newest first. */
export function buildLedger(lines: LedgerLine[]): LedgerRow[] {
  const groups = new Map<string, LedgerLine[]>();
  for (const line of lines) {
    const group = groups.get(line.transactionId);
    if (group) group.push(line);
    else groups.set(line.transactionId, [line]);
  }

  const rows: LedgerRow[] = [];
  for (const [txId, group] of groups) {
    const first = group[0];
    const reversal = first.description.startsWith(REVERSAL_PREFIX);
    const hasFineIncome = group.some((l) => l.accountCode === "3003");

    let matchedAny = false;
    for (const [code, kind] of PRIMARY_ACCOUNTS) {
      // Fine imposition posts to both 3003 (Fine Income) and 1200 (Fine Receivables);
      // skip 1200 on that transaction so it isn't also shown as "Fine paid".
      if (code === "1200" && hasFineIncome) continue;

      const matches = group.filter((l) => l.accountCode === code);
      if (matches.length === 0) continue;

      matchedAny = true;
      const debitPaisa = matches.reduce((sum, l) => sum + toPaisa(l.debitAmount), 0);
      const creditPaisa = matches.reduce((sum, l) => sum + toPaisa(l.creditAmount), 0);
      const netPaisa = creditPaisa - debitPaisa;
      const { label, loanSide } = describe(kind, netPaisa, reversal);
      rows.push({
        id: `${txId}:${code}`,
        date: first.transactionDate,
        description: first.description,
        accountCode: code,
        accountName: matches[0].accountName,
        kind,
        label,
        debit: debitPaisa / 100,
        credit: creditPaisa / 100,
        runningBalance: null,
        balanceSide: null,
        amount: netPaisa / 100,
        reversal,
        loanSide,
      });
    }

    // Nothing recognisable: fall back to the first line so the entry is still
    // visible instead of silently vanishing from the member's history.
    if (!matchedAny) {
      const debitPaisa = toPaisa(first.debitAmount);
      const creditPaisa = toPaisa(first.creditAmount);
      const netPaisa = creditPaisa - debitPaisa;
      const { label, loanSide } = describe("other", netPaisa, reversal);
      rows.push({
        id: txId,
        date: first.transactionDate,
        description: first.description,
        accountCode: first.accountCode,
        accountName: first.accountName,
        kind: "other",
        label,
        debit: debitPaisa / 100,
        credit: creditPaisa / 100,
        runningBalance: null,
        balanceSide: null,
        amount: netPaisa / 100,
        reversal,
        loanSide,
      });
    }
  }

  // Sort oldest first to compute running balances per category, then reverse for display.
  rows.sort((a, b) => {
    const dayA = a.date.slice(0, 10);
    const dayB = b.date.slice(0, 10);
    if (dayA !== dayB) return dayA < dayB ? -1 : 1;
    return SAME_DAY_ORDER[a.kind] - SAME_DAY_ORDER[b.kind];
  });

  let savingsBal = 0;
  let koshBal = 0;
  let loanBal = 0;
  for (const row of rows) {
    const dr = Math.round(row.debit * 100);
    const cr = Math.round(row.credit * 100);
    if (row.kind === "savings") {
      savingsBal += cr - dr;
      row.runningBalance = Math.abs(savingsBal) / 100;
      row.balanceSide = savingsBal >= 0 ? "Cr" : "Dr";
    } else if (row.kind === "kosh") {
      koshBal += cr - dr;
      row.runningBalance = Math.abs(koshBal) / 100;
      row.balanceSide = koshBal >= 0 ? "Cr" : "Dr";
    } else if (row.kind === "loan") {
      loanBal += dr - cr;
      row.runningBalance = Math.abs(loanBal) / 100;
      row.balanceSide = loanBal >= 0 ? "Dr" : "Cr";
    } else if (row.kind === "interest") {
      // Show current loan principal balance alongside interest payments.
      row.runningBalance = Math.abs(loanBal) / 100;
      row.balanceSide = loanBal >= 0 ? "Dr" : "Cr";
    }
  }

  return rows.reverse();
}

/**
 * Per-kind totals across every row. Reversals are included with their sign, so
 * the savings total always equals the server's own deposit balance.
 */
export function summarizeLedger(rows: LedgerRow[]): LedgerTotals {
  const paisa = {
    savings: 0,
    kosh: 0,
    interest: 0,
    principalRepaid: 0,
    loansTaken: 0,
    finesPaid: 0,
  };
  for (const row of rows) {
    const value = Math.round(row.amount * 100);
    switch (row.kind) {
      case "savings":
        paisa.savings += value;
        break;
      case "kosh":
        paisa.kosh += value;
        break;
      case "interest":
        paisa.interest += value;
        break;
      case "loan":
        if (row.loanSide === "repayment") paisa.principalRepaid += value;
        else paisa.loansTaken -= value;
        break;
      case "fine_paid":
        paisa.finesPaid += value;
        break;
      default:
        break;
    }
  }
  return {
    savings: paisa.savings / 100,
    kosh: paisa.kosh / 100,
    interest: paisa.interest / 100,
    principalRepaid: paisa.principalRepaid / 100,
    loansTaken: paisa.loansTaken / 100,
    finesPaid: paisa.finesPaid / 100,
  };
}

export function matchesFilter(row: LedgerRow, filter: LedgerFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "savings":
      return row.kind === "savings";
    case "kosh":
      return row.kind === "kosh";
    case "loans":
      return row.kind === "loan" || row.kind === "interest";
    case "fines":
      return row.kind === "fine_charged" || row.kind === "fine_paid";
  }
}
