"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  ActionMenu,
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  KpiCard,
  PageHeader,
  Pagination,
  SegmentedControl,
  StatusPill,
  Table,
  TableCard,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  useToast,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LoanDrawer, type LoanRecord } from "@/components/loans/loan-drawer";

type LoanStatus = "" | "PENDING" | "APPROVED" | "DISBURSED" | "REPAID" | "DEFAULTED";

interface LoanSummary {
  totalOutstanding: string;
  totalDisbursed: string;
  totalInterestEarned: string;
  activeCount: number;
  pendingCount: number;
}

interface PendingAction {
  type: "approve" | "reject" | "disburse";
  loan: LoanRecord;
}

export default function LoansPage() {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canRequest = hasPermission(PERMISSIONS.LOANS_REQUEST);
  const canApprove = hasPermission(PERMISSIONS.LOANS_APPROVE);
  const canDisburse = hasPermission(PERMISSIONS.LOANS_DISBURSE);

  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [summary, setSummary] = useState<LoanSummary | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LoanStatus>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchLoans = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    try {
      const result = await api.getPaginated<LoanRecord>(`/loans?${params}`);
      setLoans(result.data);
      setMeta(result.meta);
    } catch {
      setLoans([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  const fetchSummary = useCallback(async () => {
    try {
      setSummary(await api.get<LoanSummary>("/loans/summary"));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const handle = setTimeout(fetchLoans, search ? 200 : 0);
    return () => clearTimeout(handle);
  }, [fetchLoans, search]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  async function confirmAction() {
    if (!pending) return;
    setBusy(true);
    try {
      const endpoint =
        pending.type === "approve"
          ? `/loans/${pending.loan.id}/approve`
          : pending.type === "reject"
            ? `/loans/${pending.loan.id}/reject`
            : `/accounting/loans/disburse`;

      if (pending.type === "disburse") {
        await api.post(endpoint, {
          loanId: pending.loan.id,
          transactionDate: new Date().toISOString().slice(0, 10),
        });
      } else {
        await api.patch(endpoint);
      }

      const label =
        pending.type === "approve"
          ? "Loan approved"
          : pending.type === "reject"
            ? "Loan rejected"
            : "Loan disbursed";
      toast(label);
      fetchLoans();
      fetchSummary();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Loans"
        description={`${meta.total} loan${meta.total === 1 ? "" : "s"} in the group`}
        actions={
          canRequest && (
            <Button icon="plus" onClick={() => setDrawerOpen(true)}>
              Request loan
            </Button>
          )
        }
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active loans"
          icon="landmark"
          loading={!summary}
          value={summary?.activeCount ?? 0}
          hint="Currently disbursed"
        />
        <KpiCard
          label="Outstanding balance"
          icon="receipt"
          loading={!summary}
          value={formatMoney(summary?.totalOutstanding ?? 0)}
          hint="Principal receivable"
        />
        <KpiCard
          label="Total disbursed"
          icon="wallet"
          loading={!summary}
          value={formatMoney(summary?.totalDisbursed ?? 0)}
          hint="Active loan principal"
        />
        <KpiCard
          label="Interest earned"
          icon="chart"
          loading={!summary}
          value={formatMoney(summary?.totalInterestEarned ?? 0)}
          hint="All-time interest income"
        />
      </section>

      <TableCard
        toolbar={
          <>
            <div className="w-full sm:max-w-xs">
              <Input
                icon="search"
                placeholder="Search by member name"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <SegmentedControl<LoanStatus>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "", label: "All" },
                { value: "PENDING", label: "Pending" },
                { value: "DISBURSED", label: "Active" },
                { value: "REPAID", label: "Repaid" },
              ]}
            />
          </>
        }
        footer={
          meta.totalPages > 1 && (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          )
        }
      >
        {!loading && loans.length === 0 ? (
          <EmptyState
            icon="landmark"
            title={search || statusFilter ? "No matching loans" : "No loans yet"}
            description={
              search || statusFilter
                ? "Try a different search or filter."
                : "Loan requests will appear here once submitted."
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Member</TH>
              <TH className="hidden md:table-cell">Principal</TH>
              <TH className="hidden lg:table-cell">Rate</TH>
              <TH className="hidden lg:table-cell">Outstanding</TH>
              <TH>Status</TH>
              <TH className="w-12" />
            </THead>
            {loading ? (
              <TableSkeleton columns={6} />
            ) : (
              <TBody>
                {loans.map((loan) => (
                  <LoanRow
                    key={loan.id}
                    loan={loan}
                    expanded={expanded === loan.id}
                    onToggle={() =>
                      setExpanded((prev) => (prev === loan.id ? null : loan.id))
                    }
                    canApprove={canApprove}
                    canDisburse={canDisburse}
                    onAction={(type) => setPending({ type, loan })}
                  />
                ))}
              </TBody>
            )}
          </Table>
        )}
      </TableCard>

      <LoanDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false);
          toast("Loan request submitted");
          fetchLoans();
          fetchSummary();
        }}
      />

      <ConfirmDialog
        open={pending !== null}
        busy={busy}
        onConfirm={confirmAction}
        onCancel={() => setPending(null)}
        destructive={pending?.type === "reject"}
        title={
          pending?.type === "approve"
            ? "Approve this loan?"
            : pending?.type === "reject"
              ? "Reject this loan?"
              : "Disburse this loan?"
        }
        confirmLabel={
          pending?.type === "approve"
            ? "Approve"
            : pending?.type === "reject"
              ? "Reject"
              : "Disburse"
        }
      >
        {pending && (
          <p>
            <strong className="font-medium text-zinc-900">
              {pending.loan.memberName}
            </strong>{" "}
            — {formatMoney(pending.loan.principalAmount)} at{" "}
            {pending.loan.interestRate}% interest.
            {pending.type === "disburse" &&
              " The amount will be recorded as cash outflow."}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}

function LoanRow({
  loan,
  expanded,
  onToggle,
  canApprove,
  canDisburse,
  onAction,
}: {
  loan: LoanRecord;
  expanded: boolean;
  onToggle: () => void;
  canApprove: boolean;
  canDisburse: boolean;
  onAction: (type: "approve" | "reject" | "disburse") => void;
}) {
  const actions = [
    {
      label: "Approve",
      icon: "circleCheck" as const,
      hidden: !canApprove || loan.status !== "PENDING",
      onSelect: () => onAction("approve"),
    },
    {
      label: "Reject",
      icon: "x" as const,
      danger: true,
      hidden: !canApprove || loan.status !== "PENDING",
      onSelect: () => onAction("reject"),
    },
    {
      label: "Disburse",
      icon: "wallet" as const,
      hidden: !canDisburse || loan.status !== "APPROVED",
      onSelect: () => onAction("disburse"),
    },
  ];

  const hasActions = actions.some((a) => !a.hidden);

  return (
    <>
      <TR onClick={onToggle} className="cursor-pointer">
        <TD>
          <div className="flex items-center gap-3">
            <Avatar name={loan.memberName} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium text-navy-900">
                  {loan.memberName}
                </p>
                {loan.loanType === "EMERGENCY" && (
                  <Badge tone="warning">Emergency</Badge>
                )}
              </div>
              <p className="text-xs text-zinc-500">
                #{loan.memberNumber} · {formatDate(loan.createdAt)}
              </p>
            </div>
          </div>
        </TD>
        <TD numeric className="hidden tabular-nums text-zinc-700 md:table-cell">
          {formatMoney(loan.principalAmount)}
        </TD>
        <TD numeric className="hidden tabular-nums text-zinc-500 lg:table-cell">
          {loan.interestRate}%
        </TD>
        <TD numeric className="hidden tabular-nums lg:table-cell">
          {loan.status === "DISBURSED" ? (
            <span className="font-medium text-amber-700">
              {formatMoney(loan.outstandingBalance)}
            </span>
          ) : loan.status === "REPAID" ? (
            <span className="text-emerald-600">Paid off</span>
          ) : (
            <span className="text-zinc-400">—</span>
          )}
        </TD>
        <TD>
          <StatusPill status={loan.status} />
        </TD>
        <TD align="right">
          {hasActions && <ActionMenu items={actions} label="Loan actions" />}
        </TD>
      </TR>
      {expanded && (
        <tr>
          <td colSpan={6} className="border-b border-zinc-100 bg-zinc-50/50 px-5 py-4">
            <LoanDetail loan={loan} />
          </td>
        </tr>
      )}
    </>
  );
}

function LoanDetail({ loan }: { loan: LoanRecord }) {
  const principal = Number(loan.principalAmount);
  const paid = Number(loan.totalPrincipalPaid);
  const pct = principal > 0 ? Math.min(100, (paid / principal) * 100) : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <p className="text-xs font-medium text-zinc-500">Loan type</p>
        <p className="mt-0.5 text-sm font-semibold text-navy-900">
          {loan.loanType === "EMERGENCY" ? "Emergency" : "Normal"}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-zinc-500">Principal</p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums text-navy-900">
          {formatMoney(loan.principalAmount)}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-zinc-500">Interest rate</p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums text-navy-900">
          {loan.interestRate}% / month
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-zinc-500">Outstanding</p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums text-navy-900">
          {loan.status === "DISBURSED"
            ? formatMoney(loan.outstandingBalance)
            : loan.status === "REPAID"
              ? "Fully repaid"
              : "—"}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-zinc-500">Interest paid</p>
        <p className="mt-0.5 text-sm font-semibold tabular-nums text-navy-900">
          {formatMoney(loan.totalInterestPaid)}
        </p>
      </div>

      {loan.purpose && (
        <div className="sm:col-span-2 lg:col-span-4">
          <p className="text-xs font-medium text-zinc-500">Purpose</p>
          <p className="mt-0.5 text-sm text-navy-900">{loan.purpose}</p>
        </div>
      )}

      {loan.disbursementDate && (
        <div>
          <p className="text-xs font-medium text-zinc-500">Disbursed on</p>
          <p className="mt-0.5 text-sm tabular-nums text-navy-900">
            {formatDate(loan.disbursementDate, "long")}
          </p>
        </div>
      )}

      {loan.status === "DISBURSED" && (
        <div className="sm:col-span-2 lg:col-span-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Repayment progress</span>
            <span className="tabular-nums">{pct.toFixed(0)}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-brand-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-xs tabular-nums text-zinc-500">
            <span>{formatMoney(loan.totalPrincipalPaid)} paid</span>
            <span>{formatMoney(loan.outstandingBalance)} remaining</span>
          </div>
        </div>
      )}
    </div>
  );
}
