"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney, formatMoneyCompact } from "@/lib/format";
import { Card, CardHeader, Skeleton } from "@/components/ui";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface AccountBalance {
  accountCode: string;
  accountName: string;
  accountType: string;
  balance: string;
}

const INCOME_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#d97706",
  "#dc2626",
  "#0891b2",
];

const FUND_COLORS = ["#2563eb", "#7c3aed", "#059669", "#d97706"];

function shortName(name: string): string {
  return name
    .replace(" Income", "")
    .replace(" Expense", "")
    .replace(" Account", "");
}

export function DashboardCharts() {
  const [balances, setBalances] = useState<AccountBalance[] | null>(null);

  useEffect(() => {
    api
      .get<AccountBalance[]>("/accounting/balances")
      .then(setBalances)
      .catch(() => setBalances([]));
  }, []);

  if (balances === null) {
    return (
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <Skeleton className="h-64 w-full rounded-lg" />
        </Card>
        <Card className="p-5">
          <Skeleton className="h-64 w-full rounded-lg" />
        </Card>
      </section>
    );
  }

  const incomeAccounts = balances
    .filter((b) => b.accountType === "INCOME" && Number(b.balance) > 0)
    .map((b) => ({
      name: shortName(b.accountName),
      value: Number(b.balance),
    }));

  const fundAccounts = balances
    .filter(
      (b) =>
        (b.accountType === "ASSET" || b.accountType === "LIABILITY") &&
        Number(b.balance) > 0,
    )
    .map((b) => ({
      name: shortName(b.accountName),
      value: Number(b.balance),
      type: b.accountType,
    }));

  const hasIncome = incomeAccounts.length > 0;
  const hasFunds = fundAccounts.length > 0;

  if (!hasIncome && !hasFunds) return null;

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      {hasIncome && (
        <Card>
          <CardHeader
            title="Income Breakdown"
            description="Distribution of income sources"
          />
          <div className="px-5 pb-5">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={incomeAccounts}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                >
                  {incomeAccounts.map((_, i) => (
                    <Cell
                      key={i}
                      fill={INCOME_COLORS[i % INCOME_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0))}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e4e4e7",
                    fontSize: "13px",
                  }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: "13px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {hasFunds && (
        <Card>
          <CardHeader
            title="Funds Overview"
            description="Assets and liabilities"
          />
          <div className="px-5 pb-5">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={fundAccounts} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#f4f4f5"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatMoneyCompact(v)}
                  tick={{ fontSize: 12, fill: "#71717a" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fontSize: 12, fill: "#71717a" }}
                />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0))}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e4e4e7",
                    fontSize: "13px",
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={28}>
                  {fundAccounts.map((_, i) => (
                    <Cell
                      key={i}
                      fill={FUND_COLORS[i % FUND_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </section>
  );
}
