"use client";

import type { BatchError, Sheet } from "@/lib/collections";
import { Alert, Button, Card, CardBody, CardHeader } from "@/components/ui";

export interface PostSummary {
  /** Members that had at least one transaction posted. */
  membersPosted: number;
  transactionsPosted: number;
  errors: BatchError[];
}

const TYPE_LABEL: Record<string, string> = {
  deposit: "Deposit",
  contribution: "Contribution",
  fine: "Fine",
  interest: "Loan interest",
  loan_repayment: "Loan repayment",
  member: "Member",
  request: "Request",
};

export function CollectionResult({
  sheet,
  period,
  summary,
  onContinue,
}: {
  sheet: Sheet;
  period: string;
  summary: PostSummary;
  onContinue: () => void;
}) {
  const names = new Map(sheet.members.map((m) => [m.id, m.fullName]));
  const failed = summary.errors.length > 0;
  const failedMembers = new Set(summary.errors.map((e) => e.memberId)).size;

  return (
    <Card>
      <CardHeader
        title={failed ? "Posted, with problems" : "Collection posted"}
        description={`${period} collection`}
      />
      <CardBody className="space-y-5">
        <Alert tone={failed ? "warning" : "success"}>
          {summary.transactionsPosted === 0 ? (
            <p>Nothing was posted.</p>
          ) : (
            <p>
              Posted {summary.transactionsPosted}{" "}
              {summary.transactionsPosted === 1 ? "transaction" : "transactions"} for {summary.membersPosted}{" "}
              {summary.membersPosted === 1 ? "member" : "members"}.
            </p>
          )}
          {failed && (
            <p className="mt-0.5">
              {summary.errors.length} {summary.errors.length === 1 ? "item" : "items"} for {failedMembers}{" "}
              {failedMembers === 1 ? "member" : "members"} weren&apos;t posted.
            </p>
          )}
        </Alert>

        {failed && (
          <>
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {summary.errors.map((error, i) => (
                <li key={`${error.memberId}-${error.type}-${i}`} className="flex flex-col gap-0.5 px-4 py-3 text-sm sm:flex-row sm:gap-4">
                  <span className="w-48 shrink-0 font-medium text-navy-900">
                    {names.get(error.memberId) ?? "Unknown member"}
                  </span>
                  <span className="w-36 shrink-0 text-zinc-500">{TYPE_LABEL[error.type] ?? error.type}</span>
                  <span className="text-red-700">{error.message}</span>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-zinc-500">
              The sheet has been kept for these members, so you can correct them and post again. Anything
              already posted is marked as recorded and won&apos;t be counted twice.
            </p>
          </>
        )}

        <Button onClick={onContinue} icon={failed ? "pencil" : "check"}>
          {failed ? "Fix and retry" : "Done"}
        </Button>
      </CardBody>
    </Card>
  );
}
