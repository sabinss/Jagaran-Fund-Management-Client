"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney } from "@/lib/format";
import {
  Badge,
  Button,
  buttonClasses,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Table,
  TableCard,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type Tone,
} from "@/components/ui";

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

interface LoanLedgerEntry {
  id: string;
  transactionId: string;
  journalRef: string;
  transactionDate: string;
  description: string;
  transactionType: string;
  accountCode: string;
  accountName: string;
  memberId: string;
  memberNumber: number;
  memberCode: string | null;
  memberName: string;
  loanId: string | null;
  amount: string;
  debitAmount: string;
  creditAmount: string;
  runningBalance: string;
  isReversal: boolean;
  status: "POSTED" | "REVERSED";
}

interface LoanLedgerResponse {
  borrowers: BorrowerSummary[];
  totals: {
    disbursed: string;
    repaid: string;
    outstanding: string;
    interestPaid: string;
  };
  entries: LoanLedgerEntry[];
}

function entryTone(entry: LoanLedgerEntry): Tone {
  if (entry.isReversal) return "danger";
  if (entry.transactionType === "Interest Paid") return "brand";
  if (entry.transactionType === "Loan Disbursement") return "warning";
  return "success";
}

export default function LoanLedgerPage() {
  const [memberId, setMemberId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<LoanLedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (memberId) params.set("memberId", memberId);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const qs = params.toString();
      const res = await api.get<LoanLedgerResponse>(
        `/accounting/loan-ledger${qs ? `?${qs}` : ""}`,
      );
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [memberId, startDate, endDate]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  const borrowers = data?.borrowers ?? [];
  const entries = data?.entries ?? [];
  const visibleBorrowers = memberId
    ? borrowers.filter((b) => b.memberId === memberId)
    : borrowers;

  const hasFilters = Boolean(memberId || startDate || endDate);

  const totalDisbursed = data?.totals.disbursed ?? "0.00";
  const totalRepaid = data?.totals.repaid ?? "0.00";
  const totalOutstanding = data?.totals.outstanding ?? "0.00";
  const totalInterest = data?.totals.interestPaid ?? "0.00";

  return (
    <div className="space-y-4">
      <PageHeader
        title="Loan Statement"
        description="Member-level loan disbursements, principal repayments, interest paid, and outstanding principal"
        actions={
          <Link
            href="/ledger?accountCode=1100"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Loan Receivables GL (1100)
          </Link>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Borrower
            </label>
            <Select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
            >
              <option value="">All borrowers ({borrowers.length})</option>
              {borrowers.map((b) => (
                <option key={b.memberId} value={b.memberId}>
                  {b.memberCode ?? `#${b.memberNumber}`} — {b.fullName}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              From date
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              To date
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="flex items-end">
            <Button
              variant="secondary"
              onClick={() => {
                setMemberId("");
                setStartDate("");
                setEndDate("");
              }}
              disabled={!hasFilters}
              className="w-full"
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {borrowers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-xs text-zinc-500">Outstanding Principal</span>
              <p className="font-semibold text-navy-900 tabular-nums">
                {formatMoney(totalOutstanding)}
              </p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Total Disbursed</span>
              <p className="font-semibold text-zinc-700 tabular-nums">
                {formatMoney(totalDisbursed)}
              </p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Principal Repaid</span>
              <p className="font-semibold text-emerald-700 tabular-nums">
                {formatMoney(totalRepaid)}
              </p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Interest Paid</span>
              <p className="font-semibold text-zinc-700 tabular-nums">
                {formatMoney(totalInterest)}
              </p>
            </div>
          </div>
          <Badge tone={Number(totalOutstanding) > 0 ? "warning" : "success"} dot>
            {Number(totalOutstanding) > 0
              ? `${visibleBorrowers.length} active`
              : "All settled"}
          </Badge>
        </div>
      )}

      {visibleBorrowers.length > 0 && (
        <Card>
          <CardHeader
            title="Borrower Summary"
            description="Total loan disbursed, principal repaid, outstanding principal, and interest paid"
          />
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Member</TH>
                <TH align="right">Disbursed</TH>
                <TH align="right">Principal Repaid</TH>
                <TH align="right">Outstanding Principal</TH>
                <TH align="right">Interest Paid</TH>
              </THead>
              <TBody>
                {visibleBorrowers.map((b) => (
                  <TR key={b.memberId}>
                    <TD>
                      <Link
                        href={`/members/${b.memberId}`}
                        className="font-medium text-navy-900 hover:underline"
                      >
                        {b.fullName}
                      </Link>
                      {b.memberCode && (
                        <span className="ml-1.5 text-xs text-zinc-400">
                          {b.memberCode}
                        </span>
                      )}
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
                      className="font-semibold text-navy-900"
                    >
                      {formatMoney(b.outstanding)}
                    </TD>
                    <TD align="right" numeric className="text-zinc-600">
                      {formatMoney(b.interestPaid)}
                    </TD>
                  </TR>
                ))}
                {visibleBorrowers.length > 1 && (
                  <TR className="bg-zinc-50/70 font-semibold">
                    <TD className="text-xs uppercase tracking-wide text-zinc-500">
                      Total
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totalDisbursed)}
                    </TD>
                    <TD align="right" numeric className="text-emerald-700">
                      {formatMoney(totalRepaid)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totalOutstanding)}
                    </TD>
                    <TD align="right" numeric className="text-zinc-600">
                      {formatMoney(totalInterest)}
                    </TD>
                  </TR>
                )}
              </TBody>
            </Table>
          </div>
        </Card>
      )}

      <TableCard>
        <CardHeader
          title="Loan Transaction History"
          description="Principal balance changes only on loan disbursements and principal repayments; interest payments do not reduce principal"
        />
        {!loading && entries.length === 0 ? (
          <EmptyState
            icon="wallet"
            title="No loan transactions"
            description="Loan disbursements, principal repayments, and interest payments will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Date</TH>
                <TH>Member</TH>
                <TH>Description</TH>
                <TH>Transaction Type</TH>
                <TH align="right">Amount</TH>
                <TH align="right">Principal Balance</TH>
              </THead>
              {loading ? (
                <TableSkeleton columns={6} rows={6} />
              ) : (
                <TBody>
                  {entries.map((e) => (
                    <TR
                      key={e.id}
                      className={e.status === "REVERSED" ? "opacity-60" : undefined}
                    >
                      <TD numeric className="whitespace-nowrap text-zinc-500">
                        {formatDate(e.transactionDate)}
                      </TD>
                      <TD>
                        <Link
                          href={`/members/${e.memberId}`}
                          className="font-medium text-navy-900 hover:underline"
                        >
                          {e.memberName}
                        </Link>
                      </TD>
                      <TD>
                        <span className="block max-w-md min-w-48 text-zinc-700 whitespace-normal">
                          {e.description}
                        </span>
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {e.journalRef}
                        </span>
                      </TD>
                      <TD>
                        <Badge tone={entryTone(e)}>{e.transactionType}</Badge>
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className={cn(
                          "font-medium",
                          e.isReversal
                            ? "text-red-700"
                            : e.transactionType === "Principal Repaid"
                              ? "text-emerald-700"
                              : "text-navy-900",
                        )}
                      >
                        {e.isReversal ? `−${formatMoney(e.amount)}` : formatMoney(e.amount)}
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className="font-semibold text-navy-900"
                      >
                        {formatMoney(e.runningBalance)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              )}
            </Table>
          </div>
        )}
      </TableCard>
    </div>
  );
}
