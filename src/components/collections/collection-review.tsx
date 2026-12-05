"use client";

import { formatDate } from "@/lib/format";
import {
  calcRow,
  checkCash,
  formatPaisa,
  toPaisa,
  type Drafts,
  type Issue,
  type Sheet,
  type Totals,
} from "@/lib/collections";
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  KpiCard,
  Table,
  TableCard,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

export function CollectionReview({
  sheet,
  drafts,
  period,
  date,
  issues,
  totals,
  transactionCount,
  cashCounted,
  onCashCountedChange,
  acknowledged,
  onAcknowledgedChange,
  submitting,
  onBack,
  onEditMember,
  onSubmit,
}: {
  sheet: Sheet;
  drafts: Drafts;
  period: string;
  date: string;
  issues: Issue[];
  totals: Totals;
  transactionCount: number;
  cashCounted: string;
  onCashCountedChange: (value: string) => void;
  acknowledged: boolean;
  onAcknowledgedChange: (value: boolean) => void;
  submitting: boolean;
  onBack: () => void;
  onEditMember: (memberId: string) => void;
  onSubmit: () => void;
}) {
  const names = new Map(sheet.members.map((m) => [m.id, m.fullName]));
  const cashIssue = checkCash(cashCounted, totals.total);

  const all = cashIssue ? [...issues, cashIssue] : issues;
  const errors = all.filter((i) => i.severity === "error");
  const warnings = all.filter((i) => i.severity === "warning");

  const collecting = sheet.members.filter((m) => calcRow(drafts[m.id]).hasAny);
  const missingBorrowers = sheet.members.filter((m) => {
    if (calcRow(drafts[m.id]).hasAny) return false;
    return m.loans.some((l) => !l.interestRecordedThisPeriod);
  });
  const missingInterest = missingBorrowers.reduce(
    (sum, m) =>
      sum +
      m.loans
        .filter((l) => !l.interestRecordedThisPeriod)
        .reduce((s, l) => s + (toPaisa(l.expectedInterest) ?? 0), 0),
    0,
  );

  const blocked = errors.length > 0 || (warnings.length > 0 && !acknowledged);

  return (
    <div className="space-y-6">
      {errors.length > 0 && (
        <Alert>
          <p className="font-medium">
            Fix {errors.length === 1 ? "this problem" : `these ${errors.length} problems`} before posting
          </p>
          <IssueList issues={errors} names={names} onEdit={onEditMember} />
        </Alert>
      )}

      {warnings.length > 0 && (
        <Alert tone="warning">
          <p className="font-medium">
            {warnings.length === 1 ? "1 thing to check" : `${warnings.length} things to check`}
          </p>
          <IssueList issues={warnings} names={names} onEdit={onEditMember} />
        </Alert>
      )}

      {missingBorrowers.length > 0 && (
        <Alert tone="info">
          <p className="font-medium">
            {missingBorrowers.length === 1
              ? "1 borrower has nothing entered"
              : `${missingBorrowers.length} borrowers have nothing entered`}
          </p>
          <p className="mt-0.5 text-[13px]">
            {missingBorrowers.map((m) => m.fullName).join(", ")}. Their loan interest
            ({formatPaisa(missingInterest)} in total) won&apos;t be collected this time.
          </p>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total cash"
          icon="wallet"
          value={formatPaisa(totals.total)}
          hint={`${totals.members} ${totals.members === 1 ? "member" : "members"}, ${transactionCount} ledger transactions`}
        />
        <KpiCard label="Deposits" icon="landmark" value={formatPaisa(totals.deposit)} hint="Savings, refundable" />
        <KpiCard label="Contributions" icon="receipt" value={formatPaisa(totals.kosh)} hint="Group fund" />
        <KpiCard
          label="Loans and fines"
          icon="chart"
          value={formatPaisa(totals.interest + totals.principal + totals.fine)}
          hint={`${formatPaisa(totals.interest)} interest, ${formatPaisa(totals.principal)} principal, ${formatPaisa(totals.fine)} fines`}
        />
      </div>

      <Card>
        <CardHeader
          title="Check the cash"
          description="Count the cash from the meeting and enter it. Any difference stops the post until it's sorted out."
        />
        <CardBody className="flex flex-wrap items-end gap-6">
          <Field label="Cash counted" htmlFor="col-cash" optional className="w-48">
            <Input
              id="col-cash"
              inputMode="decimal"
              placeholder={formatPaisa(totals.total).replace("Rs. ", "")}
              value={cashCounted}
              onChange={(e) => onCashCountedChange(e.target.value)}
            />
          </Field>
          <div className="pb-2 text-sm">
            <span className="text-zinc-500">Sheet adds up to </span>
            <span className="font-medium text-navy-900 tabular-nums">{formatPaisa(totals.total)}</span>
            {cashCounted.trim() !== "" && !cashIssue && (
              <span className="ml-3 font-medium text-emerald-700">Matches</span>
            )}
          </div>
        </CardBody>
      </Card>

      <TableCard>
        <Table>
          <THead>
            <TH>Member</TH>
            <TH align="right">Deposit</TH>
            <TH align="right">Contribution</TH>
            <TH align="right">Fine</TH>
            <TH align="right">Interest</TH>
            <TH align="right">Principal</TH>
            <TH align="right">Total</TH>
          </THead>
          <tbody className="divide-y divide-zinc-100">
            {collecting.map((member) => {
              const row = calcRow(drafts[member.id]);
              return (
                <TR key={member.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar name={member.fullName} size="sm" />
                      <div>
                        <div className="font-medium text-navy-900">{member.fullName}</div>
                        <div className="text-xs text-zinc-500">#{member.memberNumber}</div>
                      </div>
                    </div>
                  </TD>
                  <Amount value={row.deposit} />
                  <Amount value={row.kosh} />
                  <Amount value={row.fine} />
                  <Amount value={row.interest} />
                  <Amount value={row.principal} />
                  <TD align="right" numeric className="font-medium text-navy-900">
                    {formatPaisa(row.total)}
                  </TD>
                </TR>
              );
            })}
          </tbody>
          <tfoot className="border-t border-zinc-200 bg-zinc-50/60 text-[13px] font-medium text-navy-900">
            <tr>
              <td className="h-11 px-4">Total</td>
              <FootAmount value={totals.deposit} />
              <FootAmount value={totals.kosh} />
              <FootAmount value={totals.fine} />
              <FootAmount value={totals.interest} />
              <FootAmount value={totals.principal} />
              <FootAmount value={totals.total} />
            </tr>
          </tfoot>
        </Table>
      </TableCard>

      <Card>
        <CardBody className="space-y-4">
          {warnings.length > 0 && errors.length === 0 && (
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-navy-900">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => onAcknowledgedChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-brand-600"
              />
              I&apos;ve checked the {warnings.length === 1 ? "warning" : `${warnings.length} warnings`} above and want to post anyway.
            </label>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-zinc-500">
              Posts {transactionCount} ledger {transactionCount === 1 ? "transaction" : "transactions"} for{" "}
              {period}, dated {date ? formatDate(`${date}T00:00:00`, "long") : "—"}. Posted entries can&apos;t be
              edited, only reversed.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" icon="arrowLeft" onClick={onBack} disabled={submitting}>
                Back to sheet
              </Button>
              <Button icon="check" disabled={blocked} loading={submitting} onClick={onSubmit}>
                Approve and post
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function IssueList({
  issues,
  names,
  onEdit,
}: {
  issues: Issue[];
  names: Map<string, string>;
  onEdit: (memberId: string) => void;
}) {
  return (
    <ul className="mt-1.5 space-y-1 text-[13px]">
      {issues.map((issue, i) => (
        <li key={`${issue.memberId ?? "batch"}-${i}`} className="flex items-start justify-between gap-3">
          <span>
            {issue.memberId && <strong className="font-medium">{names.get(issue.memberId)}: </strong>}
            {issue.message}
          </span>
          {issue.memberId && (
            <button
              type="button"
              onClick={() => onEdit(issue.memberId as string)}
              className="shrink-0 font-medium underline underline-offset-2 hover:no-underline"
            >
              Edit
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function Amount({ value }: { value: number }) {
  return (
    <TD align="right" numeric>
      {value > 0 ? formatPaisa(value) : <span className="text-zinc-300">—</span>}
    </TD>
  );
}

function FootAmount({ value }: { value: number }) {
  return (
    <td className="h-11 px-4 text-right whitespace-nowrap tabular-nums">
      {value > 0 ? formatPaisa(value) : <span className="text-zinc-300">—</span>}
    </td>
  );
}
