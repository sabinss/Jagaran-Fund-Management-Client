"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  Card,
  CardHeader,
  EmptyState,
  Icon,
  KpiCard,
  PageHeader,
  StatusPill,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  TableSkeleton,
  buttonClasses,
  type IconName,
} from "@/components/ui";
import { useCommandMenu } from "@/components/admin/command-menu";
import { requestAction } from "@/components/admin/actions";
import {
  CollectionDrawer,
  type CollectionSummary,
} from "@/components/dashboard/collection-drawer";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";

interface AccountBalance {
  accountCode: string;
  accountName: string;
  accountType: string;
  balance: string;
}

interface Transaction {
  id: string;
  transactionDate: string;
  description: string;
  status: string;
  entries: Array<{ debitAmount: string }>;
}

interface MemberCounts {
  total: number;
  active: number;
  inactive: number;
}

type Loadable<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: T };

type CollectionKind = CollectionSummary["kind"];

const COLLECTION_COPY: Record<
  CollectionKind,
  { title: string; description: string }
> = {
  contributions: {
    title: "Kosh contribution",
    description: "Members who have contributed to the kosh",
  },
  fines: {
    title: "Fine collection",
    description: "Members who have paid fines",
  },
};

const ACCOUNTS = {
  cash: "1001",
  bank: "1002",
  loans: "1100",
  deposits: "2001",
};

function balanceOf(balances: AccountBalance[], code: string): number {
  return Number(balances.find((b) => b.accountCode === code)?.balance ?? 0);
}

export default function DashboardOverview() {
  const { user, hasPermission } = useAuth();
  const { open: openCommandMenu } = useCommandMenu();
  const canViewMembers = hasPermission(PERMISSIONS.MEMBERS_VIEW);
  const canViewReports = hasPermission(PERMISSIONS.REPORTS_VIEW);
  const canViewTransactions = hasPermission(PERMISSIONS.COLLECTIONS_VIEW);
  const canCreateMembers = hasPermission(PERMISSIONS.MEMBERS_CREATE);

  const [counts, setCounts] = useState<MemberCounts | null>(null);
  const [balances, setBalances] = useState<AccountBalance[] | null>(null);
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [collections, setCollections] = useState<
    Record<CollectionKind, Loadable<CollectionSummary>>
  >({ contributions: { status: "loading" }, fines: { status: "loading" } });
  const [openCollection, setOpenCollection] = useState<CollectionKind | null>(
    null,
  );

  useEffect(() => {
    if (canViewMembers) {
      Promise.all([
        api.getPaginated("/members?limit=1"),
        api.getPaginated("/members?limit=1&status=ACTIVE"),
        api.getPaginated("/members?limit=1&status=INACTIVE"),
      ])
        .then(([all, active, inactive]) =>
          setCounts({
            total: all.meta.total,
            active: active.meta.total,
            inactive: inactive.meta.total,
          }),
        )
        .catch(() => setCounts({ total: 0, active: 0, inactive: 0 }));
    }
    if (canViewReports) {
      api
        .get<AccountBalance[]>("/accounting/balances")
        .then(setBalances)
        .catch(() => setBalances([]));
    }
    if (canViewTransactions) {
      api
        .getPaginated<Transaction>("/accounting/transactions?limit=6")
        .then((res) => setTransactions(res.data))
        .catch(() => setTransactions([]));

      (["contributions", "fines"] as const).forEach((kind) => {
        api
          .get<CollectionSummary>(`/accounting/collections/${kind}`)
          .then((data) =>
            setCollections((prev) => ({
              ...prev,
              [kind]: { status: "ready", data },
            })),
          )
          .catch(() =>
            setCollections((prev) => ({ ...prev, [kind]: { status: "error" } })),
          );
      });
    }
  }, [canViewMembers, canViewReports, canViewTransactions]);

  function collectionCard(kind: CollectionKind, icon: IconName, label: string) {
    const state = collections[kind];
    const ready = state.status === "ready" ? state.data : null;
    return (
      <KpiCard
        label={label}
        icon={icon}
        loading={state.status === "loading"}
        value={ready ? formatMoney(ready.total) : "—"}
        hint={
          state.status === "error"
            ? "Couldn't load this figure"
            : ready
              ? ready.memberCount === 0
                ? "No payments yet"
                : `Paid by ${ready.memberCount} ${ready.memberCount === 1 ? "member" : "members"}`
              : undefined
        }
        onClick={ready ? () => setOpenCollection(kind) : undefined}
        actionLabel="View members"
      />
    );
  }

  const openSummary =
    openCollection && collections[openCollection].status === "ready"
      ? (collections[openCollection] as { data: CollectionSummary }).data
      : null;

  const funds = balances
    ? balanceOf(balances, ACCOUNTS.cash) + balanceOf(balances, ACCOUNTS.bank)
    : 0;
  const income = balances
    ? balances
        .filter((b) => b.accountType === "INCOME")
        .reduce((sum, b) => sum + Number(b.balance), 0)
    : 0;
  const activeShare =
    counts && counts.total > 0
      ? Math.round((counts.active / counts.total) * 100)
      : 0;

  const quickActions: Array<{
    label: string;
    description: string;
    icon: IconName;
    onClick?: () => void;
    href?: string;
    show: boolean;
  }> = [
    {
      label: "Add member",
      description: "Register a new group member",
      icon: "userPlus",
      href: "/members",
      onClick: () => requestAction("new-member"),
      show: canCreateMembers,
    },
    {
      label: "Import members",
      description: "Bulk upload from a CSV file",
      icon: "upload",
      href: "/members/import",
      show: canCreateMembers,
    },
    {
      label: "Invite user",
      description: "Give someone a login",
      icon: "key",
      href: "/users",
      onClick: () => requestAction("new-user"),
      show: hasPermission(PERMISSIONS.AUTH_MANAGE_USERS),
    },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.name.split(" ")[0] ?? ""}`}
        description="Here's what's happening across the group."
        actions={
          <button
            type="button"
            onClick={openCommandMenu}
            className={buttonClasses({ variant: "secondary" })}
          >
            <Icon name="search" size={15} />
            Quick search
            <span className="ml-1 text-xs text-zinc-400">⌘K</span>
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canViewMembers && (
          <KpiCard
            label="Members"
            icon="users"
            loading={!counts}
            value={counts?.total ?? 0}
            hint={
              counts
                ? `${counts.active} active · ${counts.inactive} inactive`
                : undefined
            }
          />
        )}
        {canViewMembers && (
          <KpiCard
            label="Active rate"
            icon="trendingUp"
            loading={!counts}
            value={`${activeShare}%`}
            hint="Share of members currently active"
          />
        )}
        {canViewReports && (
          <KpiCard
            label="Funds available"
            icon="wallet"
            loading={!balances}
            value={formatMoney(funds)}
            hint="Cash in hand + bank"
          />
        )}
        {canViewReports && (
          <KpiCard
            label="Member deposits"
            icon="landmark"
            loading={!balances}
            value={formatMoney(
              balances ? balanceOf(balances, ACCOUNTS.deposits) : 0,
            )}
            hint="Total savings held"
          />
        )}
        {canViewTransactions &&
          collectionCard("contributions", "heart", "Kosh contribution")}
        {canViewTransactions && collectionCard("fines", "alert", "Fine collection")}
        {canViewReports && (
          <KpiCard
            label="Loans outstanding"
            icon="receipt"
            loading={!balances}
            value={formatMoney(
              balances ? balanceOf(balances, ACCOUNTS.loans) : 0,
            )}
            hint="Principal receivable"
          />
        )}
        {canViewReports && (
          <KpiCard
            label="Income to date"
            icon="chart"
            loading={!balances}
            value={formatMoney(income)}
            hint="Interest, fines and fees"
          />
        )}
      </section>

      {canViewReports && (
        <div className="mt-6">
          <DashboardCharts />
        </div>
      )}

      {openCollection && (
        <CollectionDrawer
          open
          onClose={() => setOpenCollection(null)}
          title={COLLECTION_COPY[openCollection].title}
          description={COLLECTION_COPY[openCollection].description}
          summary={openSummary}
          linkMembers={canViewMembers}
        />
      )}

      <section className="mt-6 grid gap-6 lg:grid-cols-3">
        {canViewTransactions && (
          <Card className="overflow-hidden lg:col-span-2">
            <CardHeader
              title="Recent transactions"
              description="Latest postings to the ledger"
            />
            {transactions && transactions.length === 0 ? (
              <EmptyState
                icon="book"
                title="No transactions yet"
                description="Deposits, loans and repayments will appear here once recorded."
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <THead>
                    <TH>Description</TH>
                    <TH>Date</TH>
                    <TH>Status</TH>
                    <TH align="right">Amount</TH>
                  </THead>
                  {!transactions ? (
                    <TableSkeleton columns={4} rows={5} />
                  ) : (
                    <TBody>
                      {transactions.map((t) => (
                        <TR key={t.id}>
                          <TD className="max-w-xs truncate font-medium text-navy-900">
                            {t.description}
                          </TD>
                          <TD numeric className="text-zinc-500">
                            {formatDate(t.transactionDate)}
                          </TD>
                          <TD>
                            <StatusPill status={t.status} />
                          </TD>
                          <TD align="right" numeric className="text-navy-900">
                            {formatMoney(
                              t.entries.reduce(
                                (sum, e) => sum + Number(e.debitAmount),
                                0,
                              ),
                            )}
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  )}
                </Table>
              </div>
            )}
          </Card>
        )}

        <Card className={canViewTransactions ? "" : "lg:col-span-3"}>
          <CardHeader title="Quick actions" />
          <ul className="divide-y divide-zinc-100">
            {quickActions
              .filter((a) => a.show)
              .map((action) => (
                <li key={action.label}>
                  <Link
                    href={action.href ?? "#"}
                    onClick={action.onClick}
                    className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-zinc-50"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 group-hover:text-brand-600">
                      <Icon name={action.icon} size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-navy-900">
                        {action.label}
                      </span>
                      <span className="block text-xs text-zinc-500">
                        {action.description}
                      </span>
                    </span>
                    <Icon
                      name="chevronRight"
                      size={14}
                      className="text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-500"
                    />
                  </Link>
                </li>
              ))}
            <li>
              <button
                type="button"
                onClick={openCommandMenu}
                className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-zinc-50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 group-hover:text-brand-600">
                  <Icon name="search" size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-navy-900">
                    Find anything
                  </span>
                  <span className="block text-xs text-zinc-500">
                    Jump to a member or page with ⌘K
                  </span>
                </span>
              </button>
            </li>
          </ul>
        </Card>
      </section>
    </>
  );
}
