"use client";

import Link from "next/link";
import { Icon, PageHeader, type IconName } from "@/components/ui";

const REPORTS: Array<{
  title: string;
  description: string;
  href: string;
  icon: IconName;
}> = [
  {
    title: "Financial Summary",
    description: "Balance sheet snapshot — assets, liabilities, income, expenses, and equity",
    href: "/reports/financial-summary",
    icon: "landmark",
  },
  {
    title: "Savings Report",
    description: "Per-member savings deposits and kosh contributions",
    href: "/reports/savings",
    icon: "wallet",
  },
  {
    title: "Loan Report",
    description: "Loan portfolio — outstanding balances, interest earned, and borrower details",
    href: "/reports/loans",
    icon: "receipt",
  },
  {
    title: "Income & Expense",
    description: "Period profit-and-loss — all income earned vs expenses incurred",
    href: "/reports/income-expense",
    icon: "trendingUp",
  },
  {
    title: "Collection Report",
    description: "Monthly meeting collection — per-member breakdown of deposits and payments",
    href: "/reports/collections",
    icon: "calendar",
  },
  {
    title: "Member Statement",
    description: "Individual member's complete financial history with running balances",
    href: "/reports/member-statement",
    icon: "user",
  },
  {
    title: "Trial Balance",
    description: "Per-account debit and credit totals — verify the books balance",
    href: "/reports/trial-balance",
    icon: "book",
  },
];

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports"
        description="Financial reports and statements for the group"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((report) => (
          <Link
            key={report.href}
            href={report.href}
            className="group rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors group-hover:border-brand-300 group-hover:text-brand-600">
              <Icon name={report.icon} size={16} />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-navy-900">
              {report.title}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">
              {report.description}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
