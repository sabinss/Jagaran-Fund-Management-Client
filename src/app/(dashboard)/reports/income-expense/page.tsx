"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  KpiCard,
  PageHeader,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface GLAccount {
  accountCode: string;
  accountName: string;
  accountType: string;
  openingBalance: string;
  closingBalance: string;
  totalDebits: string;
  totalCredits: string;
}

interface GeneralLedgerResponse {
  accounts: GLAccount[];
}

function currentYearStart(): string {
  return `${new Date().getFullYear()}-01-01`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function IncomeExpensePage() {
  const [startDate, setStartDate] = useState(currentYearStart);
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState<GeneralLedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const qs = params.toString();
      setData(
        await api.get<GeneralLedgerResponse>(
          `/accounting/general-ledger${qs ? `?${qs}` : ""}`,
        ),
      );
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const incomeAccounts = (data?.accounts ?? []).filter(
    (a) => a.accountType === "INCOME",
  );
  const expenseAccounts = (data?.accounts ?? []).filter(
    (a) => a.accountType === "EXPENSE",
  );

  function periodAmount(a: GLAccount): number {
    return Math.abs(Number(a.closingBalance) - Number(a.openingBalance));
  }

  const totalIncome = incomeAccounts.reduce(
    (sum, a) => sum + periodAmount(a),
    0,
  );
  const totalExpenses = expenseAccounts.reduce(
    (sum, a) => sum + periodAmount(a),
    0,
  );
  const netSurplus = totalIncome - totalExpenses;

  return (
    <>
      <PageHeader
        title="Income & Expense Statement"
        description="Period profit-and-loss breakdown"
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

      <Card className="mb-6 p-4 print:hidden">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                setStartDate(currentYearStart());
                setEndDate(today());
              }}
              className="w-full"
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Total Income"
          icon="trendingUp"
          loading={loading}
          value={formatMoney(totalIncome)}
          hint="All income sources"
        />
        <KpiCard
          label="Total Expenses"
          icon="receipt"
          loading={loading}
          value={formatMoney(totalExpenses)}
          hint="All expense categories"
        />
        <KpiCard
          label={netSurplus >= 0 ? "Net Surplus" : "Net Deficit"}
          icon="chart"
          loading={loading}
          value={formatMoney(Math.abs(netSurplus))}
          hint={netSurplus >= 0 ? "Income exceeds expenses" : "Expenses exceed income"}
        />
      </section>

      {!loading && incomeAccounts.length === 0 && expenseAccounts.length === 0 ? (
        <EmptyState
          icon="chart"
          title="No income or expense data"
          description="Transactions will appear here once recorded for the selected period."
        />
      ) : (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title="Income" />
            <Table>
              <THead>
                <TH>Account</TH>
                <TH>Code</TH>
                <TH align="right">Amount</TH>
              </THead>
              {loading ? (
                <TableSkeleton columns={3} rows={4} />
              ) : (
                <TBody>
                  {incomeAccounts.map((a) => (
                    <TR key={a.accountCode}>
                      <TD className="font-medium text-navy-900">
                        {a.accountName}
                      </TD>
                      <TD numeric className="text-zinc-500">
                        {a.accountCode}
                      </TD>
                      <TD align="right" numeric className="text-emerald-700">
                        {formatMoney(periodAmount(a))}
                      </TD>
                    </TR>
                  ))}
                  <TR className="bg-zinc-50/70 font-semibold">
                    <TD
                      colSpan={2}
                      className="text-xs uppercase tracking-wide text-zinc-500"
                    >
                      Total Income
                    </TD>
                    <TD align="right" numeric className="text-emerald-700">
                      {formatMoney(totalIncome)}
                    </TD>
                  </TR>
                </TBody>
              )}
            </Table>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Expenses" />
            <Table>
              <THead>
                <TH>Account</TH>
                <TH>Code</TH>
                <TH align="right">Amount</TH>
              </THead>
              {loading ? (
                <TableSkeleton columns={3} rows={3} />
              ) : (
                <TBody>
                  {expenseAccounts.length === 0 ? (
                    <TR>
                      <TD colSpan={3} className="text-center text-zinc-500">
                        No expenses recorded
                      </TD>
                    </TR>
                  ) : (
                    <>
                      {expenseAccounts.map((a) => (
                        <TR key={a.accountCode}>
                          <TD className="font-medium text-navy-900">
                            {a.accountName}
                          </TD>
                          <TD numeric className="text-zinc-500">
                            {a.accountCode}
                          </TD>
                          <TD align="right" numeric className="text-red-700">
                            {formatMoney(periodAmount(a))}
                          </TD>
                        </TR>
                      ))}
                      <TR className="bg-zinc-50/70 font-semibold">
                        <TD
                          colSpan={2}
                          className="text-xs uppercase tracking-wide text-zinc-500"
                        >
                          Total Expenses
                        </TD>
                        <TD align="right" numeric className="text-red-700">
                          {formatMoney(totalExpenses)}
                        </TD>
                      </TR>
                    </>
                  )}
                </TBody>
              )}
            </Table>
          </Card>

          {!loading && (
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between p-5">
                <span className="text-sm font-semibold text-navy-900">
                  {netSurplus >= 0 ? "Net Surplus" : "Net Deficit"}
                </span>
                <span
                  className={`text-lg font-bold tabular-nums ${netSurplus >= 0 ? "text-emerald-700" : "text-red-700"}`}
                >
                  {formatMoney(Math.abs(netSurplus))}
                </span>
              </div>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
