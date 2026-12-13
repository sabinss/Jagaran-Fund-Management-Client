"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import {
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Button,
} from "@/components/ui";

interface AccountBalance {
  accountCode: string;
  accountName: string;
  accountType: string;
  balance: string;
}

const TYPE_ORDER = ["ASSET", "LIABILITY", "INCOME", "EXPENSE", "EQUITY"] as const;

const TYPE_LABELS: Record<string, string> = {
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  INCOME: "Income",
  EXPENSE: "Expenses",
  EQUITY: "Equity",
};

export default function FinancialSummaryPage() {
  const [balances, setBalances] = useState<AccountBalance[] | null>(null);

  useEffect(() => {
    api
      .get<AccountBalance[]>("/accounting/balances")
      .then(setBalances)
      .catch(() => setBalances([]));
  }, []);

  const grouped = new Map<string, AccountBalance[]>();
  for (const b of balances ?? []) {
    const list = grouped.get(b.accountType) ?? [];
    list.push(b);
    grouped.set(b.accountType, list);
  }

  function sectionTotal(type: string): number {
    return (grouped.get(type) ?? []).reduce(
      (sum, b) => sum + Number(b.balance),
      0,
    );
  }

  const totalAssets = sectionTotal("ASSET");
  const totalLiabilities = sectionTotal("LIABILITY");
  const totalIncome = sectionTotal("INCOME");
  const totalExpenses = sectionTotal("EXPENSE");
  const totalEquity = sectionTotal("EQUITY");
  const netSurplus = totalIncome - totalExpenses;

  return (
    <>
      <PageHeader
        title="Financial Summary"
        description="Balance sheet snapshot of the group's financial position"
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

      {balances !== null && balances.length === 0 ? (
        <EmptyState
          icon="chart"
          title="No financial data"
          description="Transactions will appear here once recorded."
        />
      ) : (
        <div className="space-y-6 print:space-y-4">
          {TYPE_ORDER.map((type) => {
            const accounts = grouped.get(type);
            if (!accounts?.length) return null;
            const total = sectionTotal(type);
            return (
              <Card key={type} className="overflow-hidden">
                <CardHeader title={TYPE_LABELS[type]} />
                <Table>
                  <THead>
                    <TH>Account</TH>
                    <TH>Code</TH>
                    <TH align="right">Balance</TH>
                  </THead>
                  {!balances ? (
                    <TableSkeleton columns={3} rows={3} />
                  ) : (
                    <TBody>
                      {accounts.map((a) => (
                        <TR key={a.accountCode}>
                          <TD className="font-medium text-navy-900">
                            {a.accountName}
                          </TD>
                          <TD numeric className="text-zinc-500">
                            {a.accountCode}
                          </TD>
                          <TD
                            align="right"
                            numeric
                            className="font-medium text-navy-900"
                          >
                            {formatMoney(a.balance)}
                          </TD>
                        </TR>
                      ))}
                      <TR className="bg-zinc-50/70 font-semibold">
                        <TD
                          colSpan={2}
                          className="text-xs uppercase tracking-wide text-zinc-500"
                        >
                          Total {TYPE_LABELS[type]}
                        </TD>
                        <TD align="right" numeric className="text-navy-900">
                          {formatMoney(total)}
                        </TD>
                      </TR>
                    </TBody>
                  )}
                </Table>
              </Card>
            );
          })}

          {balances && (
            <Card className="overflow-hidden">
              <CardHeader title="Summary" />
              <div className="divide-y divide-zinc-100">
                <SummaryRow label="Total Assets" value={totalAssets} />
                <SummaryRow label="Total Liabilities" value={totalLiabilities} />
                <SummaryRow label="Total Income" value={totalIncome} />
                <SummaryRow label="Total Expenses" value={totalExpenses} />
                <SummaryRow
                  label="Net Surplus / (Deficit)"
                  value={netSurplus}
                  highlight
                />
                <SummaryRow label="Group Fund (Equity)" value={totalEquity} />
              </div>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

function SummaryRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <span
        className={
          highlight
            ? "text-sm font-semibold text-navy-900"
            : "text-sm text-zinc-700"
        }
      >
        {label}
      </span>
      <span
        className={
          highlight
            ? "text-base font-bold tabular-nums text-navy-900"
            : "text-sm font-medium tabular-nums text-navy-900"
        }
      >
        {formatMoney(value)}
      </span>
    </div>
  );
}
