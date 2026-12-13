"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  KpiCard,
  PageHeader,
  StatusPill,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface LoanSummary {
  totalOutstanding: string;
  totalDisbursed: string;
  totalInterestEarned: string;
  activeCount: number;
  pendingCount: number;
}

interface BorrowerSummary {
  memberId: string;
  memberNumber: number;
  memberCode: string | null;
  fullName: string;
  disbursed: string;
  repaid: string;
  outstanding: string;
  interestPaid: string;
}

interface LoanLedgerResponse {
  borrowers: BorrowerSummary[];
  totals: {
    disbursed: string;
    repaid: string;
    outstanding: string;
    interestPaid: string;
  };
}

export default function LoanReportPage() {
  const [summary, setSummary] = useState<LoanSummary | null>(null);
  const [ledger, setLedger] = useState<LoanLedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<LoanSummary>("/loans/summary").catch(() => null),
      api.get<LoanLedgerResponse>("/accounting/loan-ledger").catch(() => null),
    ])
      .then(([s, l]) => {
        setSummary(s);
        setLedger(l);
      })
      .finally(() => setLoading(false));
  }, []);

  const borrowers = ledger?.borrowers ?? [];
  const activeBorrowers = borrowers.filter((b) => Number(b.outstanding) > 0);

  return (
    <>
      <PageHeader
        title="Loan Report"
        description="Loan portfolio overview and borrower details"
        back={{ href: "/reports", label: "Reports" }}
        actions={
          <Button
            variant="secondary"
            icon="file"
            onClick={() => window.print()}
          >
            Print
          </Button>
        }
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Loans"
          icon="landmark"
          loading={loading}
          value={summary?.activeCount ?? 0}
          hint="Currently disbursed"
        />
        <KpiCard
          label="Outstanding Balance"
          icon="receipt"
          loading={loading}
          value={formatMoney(summary?.totalOutstanding ?? 0)}
          hint="Principal receivable"
        />
        <KpiCard
          label="Total Disbursed"
          icon="wallet"
          loading={loading}
          value={formatMoney(summary?.totalDisbursed ?? 0)}
          hint="All-time loan disbursement"
        />
        <KpiCard
          label="Interest Earned"
          icon="chart"
          loading={loading}
          value={formatMoney(summary?.totalInterestEarned ?? 0)}
          hint="All-time interest income"
        />
      </section>

      {!loading && borrowers.length === 0 ? (
        <EmptyState
          icon="landmark"
          title="No loans yet"
          description="Loan data will appear here once disbursed."
        />
      ) : (
        <>
          {activeBorrowers.length > 0 && (
            <Card className="mb-6 overflow-hidden">
              <CardHeader
                title="Active Borrowers"
                description={`${activeBorrowers.length} member${activeBorrowers.length === 1 ? "" : "s"} with outstanding loans`}
              />
              <div className="overflow-x-auto">
                <Table>
                  <THead>
                    <TH>Member</TH>
                    <TH align="right">Disbursed</TH>
                    <TH align="right">Principal Repaid</TH>
                    <TH align="right">Outstanding</TH>
                    <TH align="right">Interest Paid</TH>
                  </THead>
                  {loading ? (
                    <TableSkeleton columns={5} rows={5} />
                  ) : (
                    <TBody>
                      {activeBorrowers.map((b) => (
                        <TR key={b.memberId}>
                          <TD>
                            <Link
                              href={`/members/${b.memberId}`}
                              className="font-medium text-navy-900 hover:underline"
                            >
                              {b.fullName}
                            </Link>
                            <span className="ml-1.5 text-xs text-zinc-400">
                              #{b.memberNumber}
                            </span>
                          </TD>
                          <TD align="right" numeric>
                            {formatMoney(b.disbursed)}
                          </TD>
                          <TD align="right" numeric className="text-emerald-700">
                            {formatMoney(b.repaid)}
                          </TD>
                          <TD
                            align="right"
                            numeric
                            className="font-semibold text-amber-700"
                          >
                            {formatMoney(b.outstanding)}
                          </TD>
                          <TD align="right" numeric className="text-zinc-600">
                            {formatMoney(b.interestPaid)}
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  )}
                </Table>
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader
              title="All Borrowers"
              description="Complete loan history for all members"
            />
            <div className="overflow-x-auto">
              <Table>
                <THead>
                  <TH>Member</TH>
                  <TH align="right">Disbursed</TH>
                  <TH align="right">Principal Repaid</TH>
                  <TH align="right">Outstanding</TH>
                  <TH align="right">Interest Paid</TH>
                </THead>
                {loading ? (
                  <TableSkeleton columns={5} rows={8} />
                ) : (
                  <TBody>
                    {borrowers.map((b) => (
                      <TR key={b.memberId}>
                        <TD>
                          <Link
                            href={`/members/${b.memberId}`}
                            className="font-medium text-navy-900 hover:underline"
                          >
                            {b.fullName}
                          </Link>
                          <span className="ml-1.5 text-xs text-zinc-400">
                            #{b.memberNumber}
                          </span>
                        </TD>
                        <TD align="right" numeric>
                          {formatMoney(b.disbursed)}
                        </TD>
                        <TD align="right" numeric className="text-emerald-700">
                          {formatMoney(b.repaid)}
                        </TD>
                        <TD align="right" numeric className="font-semibold text-navy-900">
                          {formatMoney(b.outstanding)}
                        </TD>
                        <TD align="right" numeric className="text-zinc-600">
                          {formatMoney(b.interestPaid)}
                        </TD>
                      </TR>
                    ))}
                    {borrowers.length > 1 && ledger && (
                      <TR className="bg-zinc-50/70 font-semibold">
                        <TD className="text-xs uppercase tracking-wide text-zinc-500">
                          Total
                        </TD>
                        <TD align="right" numeric className="text-navy-900">
                          {formatMoney(ledger.totals.disbursed)}
                        </TD>
                        <TD align="right" numeric className="text-emerald-700">
                          {formatMoney(ledger.totals.repaid)}
                        </TD>
                        <TD align="right" numeric className="text-navy-900">
                          {formatMoney(ledger.totals.outstanding)}
                        </TD>
                        <TD align="right" numeric className="text-zinc-600">
                          {formatMoney(ledger.totals.interestPaid)}
                        </TD>
                      </TR>
                    )}
                  </TBody>
                )}
              </Table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
