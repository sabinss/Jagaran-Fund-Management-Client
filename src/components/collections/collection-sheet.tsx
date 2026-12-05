"use client";

import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import {
  calcRow,
  emptyDraft,
  formatPaisa,
  markPaid,
  selectedLoan,
  type Drafts,
  type Issue,
  type PaymentStatus,
  type RowDraft,
  type Sheet,
  type SheetMember,
  type Standards,
  type Totals,
} from "@/lib/collections";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Icon,
  Input,
  Select,
  SegmentedControl,
  TableCard,
  Table,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

type Filter = "all" | "entered" | "empty";

const COLUMNS = [
  "Member",
  "Deposit",
  "Contribution",
  "Fine",
  "Loan interest",
  "Loan principal",
  "Total",
  "",
];

export function CollectionSheet({
  sheet,
  drafts,
  onDraftsChange,
  standards,
  onStandardsChange,
  period,
  date,
  onPeriodChange,
  onDateChange,
  issues,
  totals,
  onReview,
}: {
  sheet: Sheet;
  drafts: Drafts;
  onDraftsChange: Dispatch<SetStateAction<Drafts>>;
  standards: Standards;
  onStandardsChange: (next: Standards) => void;
  period: string;
  date: string;
  onPeriodChange: (period: string) => void;
  onDateChange: (date: string) => void;
  issues: Issue[];
  totals: Totals;
  onReview: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const issuesByMember = useMemo(() => {
    const map = new Map<string, Issue[]>();
    for (const issue of issues) {
      if (!issue.memberId) continue;
      map.set(issue.memberId, [...(map.get(issue.memberId) ?? []), issue]);
    }
    return map;
  }, [issues]);

  const batchIssues = issues.filter((i) => !i.memberId);
  const errorCount = issues.filter((i) => i.severity === "error").length;

  const visible = sheet.members.filter((m) => {
    const q = query.trim().toLowerCase();
    if (q && !m.fullName.toLowerCase().includes(q) && !String(m.memberNumber).includes(q)) {
      return false;
    }
    const entered = calcRow(drafts[m.id]).hasAny;
    if (filter === "entered") return entered;
    if (filter === "empty") return !entered;
    return true;
  });

  function patchRow(member: SheetMember, patch: Partial<RowDraft>) {
    onDraftsChange((prev) => ({
      ...prev,
      [member.id]: {
        ...(prev[member.id] ?? { ...emptyDraft(), loanId: member.loans[0]?.id ?? "" }),
        ...patch,
      },
    }));
  }

  function fillPaid(member: SheetMember) {
    onDraftsChange((prev) => ({
      ...prev,
      [member.id]: markPaid(member, prev[member.id], standards),
    }));
  }

  function fillAllPaid() {
    onDraftsChange((prev) => {
      const next = { ...prev };
      for (const member of sheet.members) next[member.id] = markPaid(member, prev[member.id], standards);
      return next;
    });
  }

  function clearRow(id: string) {
    onDraftsChange((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Collection details"
          description="Which month this is for, and the usual amounts used when you mark members as paid."
        />
        <CardBody className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Month" htmlFor="col-period">
            <Input
              id="col-period"
              type="month"
              value={period}
              onChange={(e) => e.target.value && onPeriodChange(e.target.value)}
            />
          </Field>
          <Field label="Meeting date" htmlFor="col-date">
            <Input
              id="col-date"
              type="date"
              value={date}
              onChange={(e) => onDateChange(e.target.value)}
            />
          </Field>
          <Field label="Usual deposit" htmlFor="col-std-deposit">
            <Input
              id="col-std-deposit"
              inputMode="decimal"
              value={standards.deposit}
              onChange={(e) => onStandardsChange({ ...standards, deposit: e.target.value })}
            />
          </Field>
          <Field label="Usual contribution" htmlFor="col-std-kosh">
            <Input
              id="col-std-kosh"
              inputMode="decimal"
              value={standards.kosh}
              onChange={(e) => onStandardsChange({ ...standards, kosh: e.target.value })}
            />
          </Field>
          <Field label="Fine reason" htmlFor="col-fine-reason" hint="Used for every fine below.">
            <Input
              id="col-fine-reason"
              maxLength={255}
              value={standards.fineReason}
              onChange={(e) => onStandardsChange({ ...standards, fineReason: e.target.value })}
            />
          </Field>
        </CardBody>
        {batchIssues.length > 0 && (
          <ul className="space-y-1 border-t border-zinc-100 px-5 py-3 text-[13px]">
            {batchIssues.map((issue) => (
              <li
                key={issue.message}
                className={issue.severity === "error" ? "text-red-700" : "text-amber-700"}
              >
                {issue.message}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <TableCard
        toolbar={
          <>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="w-full sm:w-60">
                <Input
                  icon="search"
                  placeholder="Find a member"
                  aria-label="Find a member"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <SegmentedControl<Filter>
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "entered", label: "Entered" },
                  { value: "empty", label: "Not collected" },
                ]}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" icon="check" onClick={fillAllPaid}>
                Mark all paid
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={Object.keys(drafts).length === 0}
                onClick={() => onDraftsChange({})}
              >
                Clear all
              </Button>
            </div>
          </>
        }
      >
        {sheet.members.length === 0 ? (
          <EmptyState
            icon="users"
            title="No active members"
            description="Add members before recording a collection."
          />
        ) : (
          <Table>
            <THead>
              {COLUMNS.map((label, i) => (
                <TH
                  key={label || "actions"}
                  align={i >= 1 && i <= 6 ? "right" : "left"}
                  className={i === 0 ? "sticky left-0 z-10 bg-zinc-50" : undefined}
                >
                  {label}
                </TH>
              ))}
            </THead>
            <tbody className="divide-y divide-zinc-100">
              {visible.map((member) => (
                <SheetRow
                  key={member.id}
                  member={member}
                  draft={drafts[member.id]}
                  period={period}
                  issues={issuesByMember.get(member.id) ?? []}
                  onPatch={(patch) => patchRow(member, patch)}
                  onMarkPaid={() => fillPaid(member)}
                  onClear={() => clearRow(member.id)}
                />
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-10 text-center text-[13px] text-zinc-500">
                    No members match.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="border-t border-zinc-200 bg-zinc-50/60 text-[13px] font-medium text-navy-900">
              <tr>
                <td className="sticky left-0 z-10 h-11 bg-zinc-50 px-4">
                  {totals.members} of {sheet.members.length} collecting
                </td>
                <TotalCell value={totals.deposit} />
                <TotalCell value={totals.kosh} />
                <TotalCell value={totals.fine} />
                <TotalCell value={totals.interest} />
                <TotalCell value={totals.principal} />
                <TotalCell value={totals.total} strong />
                <td />
              </tr>
            </tfoot>
          </Table>
        )}
      </TableCard>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          <span className="font-medium text-navy-900">{formatPaisa(totals.total)}</span>
          <span className="text-zinc-500"> from {totals.members} {totals.members === 1 ? "member" : "members"}</span>
          {errorCount > 0 && (
            <span className="ml-3 text-red-700">
              {errorCount} {errorCount === 1 ? "problem" : "problems"} to fix
            </span>
          )}
        </div>
        <Button
          icon="arrowRight"
          disabled={totals.members === 0}
          onClick={onReview}
        >
          Review draft
        </Button>
      </div>
    </div>
  );
}

function TotalCell({ value, strong = false }: { value: number; strong?: boolean }) {
  return (
    <td className={cn("h-11 px-4 text-right whitespace-nowrap tabular-nums", strong && "text-navy-900")}>
      {value > 0 ? formatPaisa(value) : <span className="text-zinc-300">—</span>}
    </td>
  );
}

function SheetRow({
  member,
  draft,
  period,
  issues,
  onPatch,
  onMarkPaid,
  onClear,
}: {
  member: SheetMember;
  draft: RowDraft | undefined;
  period: string;
  issues: Issue[];
  onPatch: (patch: Partial<RowDraft>) => void;
  onMarkPaid: () => void;
  onClear: () => void;
}) {
  const row = calcRow(draft);
  const loan = selectedLoan(member, draft);
  const hasErrors = issues.some((i) => i.severity === "error");
  const label = (what: string) => `${what} for ${member.fullName}`;
  const value = (field: keyof RowDraft) => draft?.[field] ?? "";

  return (
    <TR id={`row-${member.id}`} className={cn(hasErrors && "bg-red-50")}>
      <TD
        className={cn(
          "sticky left-0 z-10 max-w-72 min-w-56 py-2.5 whitespace-normal",
          hasErrors ? "bg-red-50" : "bg-white group-hover:bg-zinc-50",
        )}
      >
        <div className="flex items-start gap-3">
          <Avatar name={member.fullName} size="sm" />
          <div className="min-w-0">
            <div className="truncate font-medium text-navy-900">{member.fullName}</div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
              <span>#{member.memberNumber}</span>
              {Number(member.outstandingFines) > 0 && (
                <span className="text-amber-700" title="Fines from earlier meetings that are still unpaid">
                  Fines due {formatMoney(member.outstandingFines)}
                </span>
              )}
            </div>
            {member.loans.length > 1 && (
              <div className="mt-1.5 w-48">
                <Select
                  aria-label={label("Loan")}
                  value={loan?.id ?? ""}
                  onChange={(e) => onPatch({ loanId: e.target.value })}
                  className="h-7 text-xs"
                >
                  {member.loans.map((l) => (
                    <option key={l.id} value={l.id}>
                      Loan #{l.id.slice(0, 8)} · owes {formatMoney(l.outstandingBalance)}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {issues.length > 0 && (
              <ul className="mt-1.5 space-y-0.5">
                {issues.map((issue) => (
                  <li
                    key={issue.message}
                    className={cn(
                      "flex items-start gap-1 text-xs",
                      issue.severity === "error" ? "text-red-700" : "text-amber-700",
                    )}
                  >
                    <Icon name="alert" size={12} className="mt-0.5 shrink-0" />
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </TD>

      <TD align="right" className="py-2.5 align-top">
        {member.deposit ? (
          <PaidMark status={member.deposit} period={period} />
        ) : (
          <AmountInput
            label={label("Deposit")}
            value={value("deposit")}
            invalid={row.invalid.includes("deposit")}
            onChange={(v) => onPatch({ deposit: v })}
          />
        )}
      </TD>
      <TD align="right" className="py-2.5 align-top">
        {member.contribution ? (
          <PaidMark status={member.contribution} period={period} />
        ) : (
          <AmountInput
            label={label("Contribution")}
            value={value("kosh")}
            invalid={row.invalid.includes("kosh")}
            onChange={(v) => onPatch({ kosh: v })}
          />
        )}
      </TD>
      <TD align="right" className="py-2.5 align-top">
        <AmountInput
          label={label("Fine")}
          value={value("fine")}
          invalid={row.invalid.includes("fine")}
          onChange={(v) => onPatch({ fine: v })}
        />
      </TD>

      <TD align="right" className="py-2.5 align-top">
        {loan ? (
          <AmountInput
            label={label("Loan interest")}
            value={value("interest")}
            invalid={row.invalid.includes("interest")}
            onChange={(v) => onPatch({ interest: v, loanId: loan.id })}
            hint={
              loan.interestRecordedThisPeriod ? (
                <span className="text-amber-700">Recorded this month</span>
              ) : (
                <button
                  type="button"
                  className="text-brand-700 hover:underline"
                  onClick={() => onPatch({ interest: loan.expectedInterest, loanId: loan.id })}
                >
                  Due {formatMoney(loan.expectedInterest)}
                </button>
              )
            }
          />
        ) : (
          <span className="block py-2 text-zinc-300">—</span>
        )}
      </TD>
      <TD align="right" className="py-2.5 align-top">
        {loan ? (
          <AmountInput
            label={label("Loan principal")}
            value={value("principal")}
            invalid={row.invalid.includes("principal")}
            onChange={(v) => onPatch({ principal: v, loanId: loan.id })}
            hint={<span className="text-zinc-400">Owes {formatMoney(loan.outstandingBalance)}</span>}
          />
        ) : (
          <span className="block py-2 text-zinc-300">—</span>
        )}
      </TD>

      <TD align="right" numeric className="py-2.5 align-top font-medium text-navy-900">
        <span className="block py-2">
          {row.total > 0 ? formatPaisa(row.total) : <span className="font-normal text-zinc-300">—</span>}
        </span>
      </TD>

      <TD align="right" className="py-2.5 align-top">
        <div className="flex items-center justify-end gap-1 pt-0.5">
          <Button variant="ghost" size="sm" onClick={onMarkPaid} aria-label={`Mark ${member.fullName} as paid`}>
            Mark paid
          </Button>
          {(row.hasAny || draft) && (
            <Button
              variant="ghost"
              size="icon"
              icon="x"
              onClick={onClear}
              aria-label={`Clear ${member.fullName}`}
            />
          )}
        </div>
      </TD>
    </TR>
  );
}

function AmountInput({
  label,
  value,
  invalid,
  hint,
  onChange,
}: {
  label: string;
  value: string;
  invalid: boolean;
  hint?: ReactNode;
  onChange: (value: string) => void;
}) {
  return (
    <div className="ml-auto w-28">
      <Input
        aria-label={label}
        aria-invalid={invalid || undefined}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 text-right tabular-nums",
          invalid && "border-red-400 focus:border-red-500 focus:ring-red-500/15",
        )}
      />
      {hint && <div className="mt-1 text-right text-[11px]">{hint}</div>}
    </div>
  );
}

function PaidMark({ status, period }: { status: PaymentStatus; period: string }) {
  if (status === "POSTED") {
    return (
      <span
        className="inline-flex items-center gap-1 py-2 text-xs font-medium text-emerald-700"
        title={`Already recorded for ${period}`}
      >
        <Icon name="check" size={13} />
        Recorded
      </span>
    );
  }
  return (
    <span
      className="inline-block py-1.5"
      title="Recorded and then reversed. A reversed payment can't be recorded again for the same month."
    >
      <Badge tone="warning">Reversed</Badge>
    </span>
  );
}
