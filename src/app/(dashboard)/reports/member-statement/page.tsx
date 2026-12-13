"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type Paginated } from "@/lib/api";
import { formatDayMonthYear, formatMoney } from "@/lib/format";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  KpiCard,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface Member {
  id: string;
  memberNumber: number;
  fullName: string;
  status: string;
}

interface StatementSummary {
  savings: string;
  koshPaid: string;
  loansDisbursed: string;
  principalRepaid: string;
  outstandingPrincipal: string;
  interestPaid: string;
  finesCharged: string;
  finesPaid: string;
  outstandingFines: string;
}

interface StatementRow {
  id: string;
  transactionId: string;
  journalRef: string;
  date: string;
  description: string;
  transactionType: string;
  category: string;
  amount: string;
  signedAmount: string;
  principalBalance: string;
  isReversal: boolean;
  status: "POSTED" | "REVERSED";
}

interface MemberStatement {
  memberId: string;
  summary: StatementSummary;
  transactions: StatementRow[];
}

export default function MemberStatementPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [memberId, setMemberId] = useState("");
  const [statement, setStatement] = useState<MemberStatement | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .getPaginated<Member>("/members?limit=100&status=ACTIVE")
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, []);

  const fetchStatement = useCallback(async () => {
    if (!memberId) {
      setStatement(null);
      return;
    }
    setLoading(true);
    try {
      setStatement(
        await api.get<MemberStatement>(
          `/accounting/members/${memberId}/statement`,
        ),
      );
    } catch {
      setStatement(null);
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    fetchStatement();
  }, [fetchStatement]);

  const selected = members.find((m) => m.id === memberId);
  const summary = statement?.summary;
  const rows = statement?.transactions ?? [];

  return (
    <>
      <PageHeader
        title="Member Statement"
        description="Individual member's complete financial history"
        back={{ href: "/reports", label: "Reports" }}
        actions={
          memberId && (
            <Button
              variant="secondary"
              icon="file"
              onClick={() => window.print()}
            >
              Print
            </Button>
          )
        }
      />

      <Card className="mb-6 p-4 print:hidden">
        <label className="mb-1 block text-xs font-medium text-zinc-500">
          Select member
        </label>
        <Select
          value={memberId}
          onChange={(e) => setMemberId(e.target.value)}
        >
          <option value="">Choose a member...</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              #{m.memberNumber} — {m.fullName}
            </option>
          ))}
        </Select>
      </Card>

      {!memberId && (
        <EmptyState
          icon="user"
          title="Select a member"
          description="Choose a member from the dropdown above to view their statement."
        />
      )}

      {memberId && loading && (
        <Card className="overflow-hidden">
          <TableSkeleton columns={5} rows={8} />
        </Card>
      )}

      {memberId && !loading && summary && (
        <>
          {selected && (
            <div className="mb-4 flex items-center gap-3 print:mb-2">
              <Avatar name={selected.fullName} size="lg" />
              <div>
                <h2 className="text-lg font-semibold text-navy-900">
                  {selected.fullName}
                </h2>
                <p className="text-sm text-zinc-500">
                  Member #{selected.memberNumber}
                </p>
              </div>
            </div>
          )}

          <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Savings"
              icon="wallet"
              value={formatMoney(summary.savings)}
              hint="Total deposits"
            />
            <KpiCard
              label="Kosh Paid"
              icon="heart"
              value={formatMoney(summary.koshPaid)}
              hint="Contribution income"
            />
            <KpiCard
              label="Outstanding Loan"
              icon="receipt"
              value={formatMoney(summary.outstandingPrincipal)}
              hint={`Disbursed: ${formatMoney(summary.loansDisbursed)} · Repaid: ${formatMoney(summary.principalRepaid)}`}
            />
            <KpiCard
              label="Interest Paid"
              icon="chart"
              value={formatMoney(summary.interestPaid)}
              hint="All-time loan interest"
            />
            <KpiCard
              label="Fines Charged"
              icon="alert"
              value={formatMoney(summary.finesCharged)}
              hint={`Paid: ${formatMoney(summary.finesPaid)} · Due: ${formatMoney(summary.outstandingFines)}`}
            />
          </section>

          {rows.length === 0 ? (
            <EmptyState
              icon="book"
              title="No transactions"
              description="This member has no recorded transactions."
            />
          ) : (
            <Card className="overflow-hidden">
              <CardHeader
                title="Transaction History"
                description={`${rows.length} transaction${rows.length === 1 ? "" : "s"}`}
              />
              <div className="overflow-x-auto">
                <Table>
                  <THead>
                    <TH>Date</TH>
                    <TH>Description</TH>
                    <TH>Type</TH>
                    <TH align="right">Amount</TH>
                    <TH align="right">Loan Balance</TH>
                  </THead>
                  <TBody>
                    {rows.map((r) => (
                      <TR
                        key={r.id}
                        className={
                          r.status === "REVERSED" ? "opacity-60" : undefined
                        }
                      >
                        <TD numeric className="whitespace-nowrap text-zinc-500">
                          {formatDayMonthYear(r.date)}
                        </TD>
                        <TD>
                          <span className="block max-w-sm text-zinc-700 whitespace-normal">
                            {r.description}
                          </span>
                          <span className="text-[11px] text-zinc-400 tabular-nums">
                            {r.journalRef}
                          </span>
                        </TD>
                        <TD>
                          <Badge
                            tone={
                              r.isReversal
                                ? "danger"
                                : r.category === "savings"
                                  ? "success"
                                  : r.category === "loans"
                                    ? "warning"
                                    : "neutral"
                            }
                          >
                            {r.transactionType}
                          </Badge>
                        </TD>
                        <TD
                          align="right"
                          numeric
                          className={`font-medium ${Number(r.signedAmount) >= 0 ? "text-navy-900" : "text-red-700"}`}
                        >
                          {formatMoney(r.amount)}
                        </TD>
                        <TD
                          align="right"
                          numeric
                          className="font-semibold text-navy-900"
                        >
                          {Number(r.principalBalance) > 0
                            ? formatMoney(r.principalBalance)
                            : "—"}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>
            </Card>
          )}
        </>
      )}
    </>
  );
}
