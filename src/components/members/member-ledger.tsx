"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney } from "@/lib/format";
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardHeader,
  EmptyState,
  Pagination,
  SegmentedControl,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type Tone,
} from "@/components/ui";

const PAGE_SIZE = 10;

type StatementFilter = "all" | "savings" | "kosh" | "loans" | "fines";
type StatementCategory = "savings" | "kosh" | "loans" | "fines" | "other";

interface MemberStatementSummary {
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

interface MemberStatementRow {
  id: string;
  transactionId: string;
  journalRef: string;
  date: string;
  description: string;
  transactionType: string;
  category: StatementCategory;
  amount: string;
  signedAmount: string;
  principalBalance: string;
  isReversal: boolean;
  status: "POSTED" | "REVERSED";
}

interface MemberStatement {
  memberId: string;
  summary: MemberStatementSummary;
  transactions: MemberStatementRow[];
}

const FILTERS: Array<{ value: StatementFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "savings", label: "Savings" },
  { value: "kosh", label: "Kosh" },
  { value: "loans", label: "Loans" },
  { value: "fines", label: "Fines" },
];

type StatementState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: MemberStatement };

function badgeTone(row: MemberStatementRow): Tone {
  if (row.isReversal) return "danger";
  switch (row.transactionType) {
    case "Savings Deposit":
    case "Kosh Contribution":
      return "brand";
    case "Loan Disbursement":
      return "warning";
    case "Principal Repaid":
    case "Interest Paid":
    case "Fine Paid":
      return "success";
    case "Fine Charged":
      return "warning";
    default:
      return "neutral";
  }
}

/**
 * Member-facing financial statement (separate from the Accounting General Ledger).
 * All totals and principal running balances are computed server-side in Decimal.
 * Interest payments never reduce outstanding loan principal.
 */
export function MemberLedger({ memberId }: { memberId: string }) {
  const [state, setState] = useState<StatementState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<StatementFilter>("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    api
      .get<MemberStatement>(`/accounting/members/${memberId}/statement`)
      .then((data) => {
        if (active) setState({ status: "ready", data });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [memberId, attempt]);

  const statement = state.status === "ready" ? state.data : null;
  const rows = statement?.transactions ?? null;
  const visible = useMemo(() => {
    if (!rows) return [];
    if (filter === "all") return rows;
    return rows.filter((r) => r.category === filter);
  }, [rows, filter]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  function changeFilter(next: StatementFilter) {
    setFilter(next);
    setPage(1);
  }

  return (
    <Card className="mt-6">
      <CardHeader
        title="Member Financial Statement"
        description="Savings, Kosh, loans, interest, and principal balance — newest first"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {rows && rows.length > 0 && (
              <SegmentedControl
                value={filter}
                onChange={changeFilter}
                options={FILTERS}
              />
            )}
            <Link
              href={`/ledger?memberId=${memberId}`}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              General Ledger
            </Link>
          </div>
        }
      />

      {state.status === "error" && (
        <div className="space-y-3 p-5">
          <Alert>The member statement could not be loaded.</Alert>
          <Button variant="secondary" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {state.status === "loading" && (
        <div className="overflow-x-auto" aria-busy="true">
          <Table>
            <StatementHead />
            <TableSkeleton columns={5} rows={5} />
          </Table>
        </div>
      )}

      {rows && rows.length === 0 && (
        <EmptyState
          icon="receipt"
          title="No transactions yet"
          description="Deposits, loan payments, and fines appear here once posted."
        />
      )}

      {statement && rows && rows.length > 0 && (
        <>
          <dl className="grid grid-cols-2 gap-px border-b border-zinc-200 bg-zinc-200 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Savings" value={statement.summary.savings} />
            <Stat label="Kosh paid" value={statement.summary.koshPaid} />
            <Stat label="Loans disbursed" value={statement.summary.loansDisbursed} />
            <Stat label="Principal repaid" value={statement.summary.principalRepaid} />
            <Stat
              label="Outstanding principal"
              value={statement.summary.outstandingPrincipal}
              highlight
            />
            <Stat label="Interest paid" value={statement.summary.interestPaid} />
          </dl>

          {visible.length === 0 ? (
            <EmptyState
              icon="search"
              title="Nothing in this category"
              description="Try a different filter to see the rest of the statement."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <StatementHead />
                <TBody>
                  {pageRows.map((row) => (
                    <TR
                      key={row.id}
                      className={row.status === "REVERSED" ? "opacity-60" : undefined}
                    >
                      <TD numeric className="text-zinc-500">
                        {formatDate(row.date)}
                      </TD>
                      <TD>
                        <span className="block max-w-md min-w-56 text-navy-900 whitespace-normal">
                          {row.description}
                        </span>
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {row.journalRef}
                          {row.status === "REVERSED" ? " · Reversed" : ""}
                        </span>
                      </TD>
                      <TD>
                        <Badge tone={badgeTone(row)}>{row.transactionType}</Badge>
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className={cn(
                          "font-medium",
                          row.isReversal
                            ? "text-red-700"
                            : row.transactionType === "Principal Repaid" ||
                                row.transactionType === "Savings Deposit"
                              ? "text-emerald-700"
                              : "text-navy-900",
                        )}
                      >
                        {row.isReversal ? `−${formatMoney(row.amount)}` : formatMoney(row.amount)}
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className="font-semibold text-navy-900"
                      >
                        {formatMoney(row.principalBalance)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}

          {visible.length > PAGE_SIZE && (
            <div className="border-t border-zinc-200 px-4 py-3">
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                total={visible.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function StatementHead() {
  return (
    <THead>
      <TH>Date</TH>
      <TH>Description</TH>
      <TH>Transaction Type</TH>
      <TH align="right">Amount</TH>
      <TH align="right">Principal Balance</TH>
    </THead>
  );
}

function Stat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-white px-5 py-3.5">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-sm font-semibold tabular-nums",
          highlight && Number(value) > 0 ? "text-amber-700" : "text-navy-900",
        )}
      >
        {formatMoney(value)}
      </dd>
    </div>
  );
}
