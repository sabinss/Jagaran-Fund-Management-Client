"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import { RecordBankInterestDialog } from "@/components/accounting/record-bank-interest-dialog";
import {
  Badge,
  Button,
  Card,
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

type BalanceSide = "Dr" | "Cr";

interface GeneralLedgerEntry {
  id: string;
  transactionId: string;
  journalRef: string;
  transactionDate: string;
  description: string;
  referenceType: string | null;
  status: "POSTED" | "REVERSED";
  isReversal: boolean;
  memberId: string | null;
  memberNumber: number | null;
  memberCode: string | null;
  memberName: string | null;
  loanId: string | null;
  debitAmount: string;
  creditAmount: string;
  runningBalance: string;
  balanceSide: BalanceSide;
}

interface GeneralLedgerAccount {
  accountCode: string;
  accountName: string;
  accountType: string;
  normalSide: BalanceSide;
  openingBalance: string;
  openingSide: BalanceSide;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
  closingSide: BalanceSide;
  entries: GeneralLedgerEntry[];
}

interface GeneralLedgerResponse {
  accounts: GeneralLedgerAccount[];
}

interface MemberOption {
  id: string;
  memberNumber: number;
  memberCode: string | null;
  fullName: string;
}

const ACCOUNT_OPTIONS = [
  { code: "1001", label: "1001 · Cash in Hand" },
  { code: "1002", label: "1002 · Bank Account" },
  { code: "1100", label: "1100 · Loan Receivables" },
  { code: "1200", label: "1200 · Fine Receivables" },
  { code: "2001", label: "2001 · Member Deposits" },
  { code: "3001", label: "3001 · Interest Income" },
  { code: "3002", label: "3002 · Contribution Income (Kosh)" },
  { code: "3003", label: "3003 · Fine Income" },
  { code: "3004", label: "3004 · Form Charge Income" },
  { code: "3005", label: "3005 · Loan Renewal Income" },
  { code: "4001", label: "4001 · Stationery Expense" },
  { code: "4002", label: "4002 · Meeting Expense" },
  { code: "4099", label: "4099 · Miscellaneous Expense" },
  { code: "5001", label: "5001 · Group Fund" },
];

const ACCOUNT_TYPE_TONE: Record<string, Tone> = {
  ASSET: "brand",
  LIABILITY: "warning",
  INCOME: "success",
  EXPENSE: "danger",
  EQUITY: "neutral",
};

function GeneralLedgerContent() {
  const { hasPermission } = useAuth();
  const canRecord = hasPermission(PERMISSIONS.COLLECTIONS_RECORD);
  const [bankInterestOpen, setBankInterestOpen] = useState(false);

  const searchParams = useSearchParams();
  const [accountCode, setAccountCode] = useState(
    () => searchParams.get("accountCode") ?? "",
  );
  const [memberId, setMemberId] = useState(
    () => searchParams.get("memberId") ?? "",
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [result, setResult] = useState<GeneralLedgerResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPaginated<MemberOption>("/members?limit=100")
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, []);

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (accountCode) params.set("accountCode", accountCode);
      if (memberId) params.set("memberId", memberId);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const qs = params.toString();
      const data = await api.get<GeneralLedgerResponse>(
        `/accounting/general-ledger${qs ? `?${qs}` : ""}`,
      );
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [accountCode, memberId, startDate, endDate]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  function resetFilters() {
    setAccountCode("");
    setMemberId("");
    setStartDate("");
    setEndDate("");
  }

  const hasFilters = Boolean(accountCode || memberId || startDate || endDate);
  const accounts = result?.accounts ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="General Ledger"
        description="Account-wise double-entry ledger with independent running balances per GL account"
        actions={
          canRecord ? (
            <Button
              size="sm"
              icon="plus"
              onClick={() => setBankInterestOpen(true)}
            >
              Record Bank Interest
            </Button>
          ) : undefined
        }
      />

      <RecordBankInterestDialog
        open={bankInterestOpen}
        onClose={() => setBankInterestOpen(false)}
        onRecorded={fetchLedger}
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              GL Account
            </label>
            <Select
              value={accountCode}
              onChange={(e) => setAccountCode(e.target.value)}
            >
              <option value="">All active accounts</option>
              {ACCOUNT_OPTIONS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Member (sub-ledger)
            </label>
            <Select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
            >
              <option value="">All entries</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberCode ?? `#${m.memberNumber}`} — {m.fullName}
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
              onClick={resetFilters}
              disabled={!hasFilters}
              className="w-full"
            >
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <TableCard>
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Date</TH>
                <TH>Journal Ref</TH>
                <TH>Description</TH>
                <TH>Member</TH>
                <TH align="right">Debit (Dr)</TH>
                <TH align="right">Credit (Cr)</TH>
                <TH align="right">Running Balance</TH>
              </THead>
              <TableSkeleton columns={7} rows={6} />
            </Table>
          </div>
        </TableCard>
      ) : accounts.length === 0 ? (
        <TableCard>
          <EmptyState
            icon="book"
            title="No ledger activity found"
            description="Try selecting a different account or adjusting the date range."
          />
        </TableCard>
      ) : (
        <div className="space-y-6">
          {accounts.map((acc) => (
            <Card key={acc.accountCode} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50/80 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded bg-navy-900/10 px-2 py-0.5 text-xs font-semibold text-navy-900 tabular-nums">
                    {acc.accountCode}
                  </span>
                  <h2 className="text-sm font-semibold text-navy-900">
                    {acc.accountName}
                  </h2>
                  <Badge tone={ACCOUNT_TYPE_TONE[acc.accountType] ?? "neutral"}>
                    {acc.accountType}
                  </Badge>
                  <span className="text-xs text-zinc-400">
                    Normal {acc.normalSide}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-xs">
                  {startDate && (
                    <div>
                      <span className="text-zinc-500">Opening: </span>
                      <span className="font-semibold text-navy-900 tabular-nums">
                        {formatMoney(acc.openingBalance)} {acc.openingSide}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="text-zinc-500">Dr: </span>
                    <span className="font-semibold text-navy-900 tabular-nums">
                      {formatMoney(acc.totalDebit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Cr: </span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      {formatMoney(acc.totalCredit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Closing: </span>
                    <span className="font-semibold text-navy-900 tabular-nums">
                      {formatMoney(acc.closingBalance)} {acc.closingSide}
                    </span>
                  </div>
                </div>
              </div>

              {acc.entries.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs text-zinc-500">
                  No entries in this period. Closing balance:{" "}
                  <span className="font-semibold text-navy-900 tabular-nums">
                    {formatMoney(acc.closingBalance)} {acc.closingSide}
                  </span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <THead>
                      <TH>Date</TH>
                      <TH>Journal Ref</TH>
                      <TH>Description</TH>
                      <TH>Member</TH>
                      <TH align="right">Debit (Dr)</TH>
                      <TH align="right">Credit (Cr)</TH>
                      <TH align="right">Running Balance</TH>
                    </THead>
                    <TBody>
                      {startDate && (
                        <TR className="bg-zinc-50/50 text-xs text-zinc-500">
                          <TD numeric>{formatDate(startDate)}</TD>
                          <TD>—</TD>
                          <TD colSpan={4} className="font-medium">
                            Opening balance brought forward
                          </TD>
                          <TD
                            align="right"
                            numeric
                            className="font-semibold text-navy-900"
                          >
                            {formatMoney(acc.openingBalance)}{" "}
                            <span className="text-[11px] font-medium text-zinc-400">
                              {acc.openingSide}
                            </span>
                          </TD>
                        </TR>
                      )}
                      {acc.entries.map((entry) => {
                        const dr = Number(entry.debitAmount);
                        const cr = Number(entry.creditAmount);
                        return (
                          <TR
                            key={entry.id}
                            className={
                              entry.status === "REVERSED" ? "opacity-60" : undefined
                            }
                          >
                            <TD numeric className="text-zinc-500">
                              {formatDate(entry.transactionDate)}
                            </TD>
                            <TD numeric className="text-xs text-zinc-500">
                              {entry.journalRef}
                            </TD>
                            <TD>
                              <span className="block max-w-md min-w-48 text-navy-900 whitespace-normal">
                                {entry.description}
                              </span>
                              {(entry.isReversal || entry.status === "REVERSED") && (
                                <span className="mt-0.5 inline-block">
                                  <Badge tone="danger">
                                    {entry.isReversal ? "Reversal" : "Reversed"}
                                  </Badge>
                                </span>
                              )}
                            </TD>
                            <TD className="text-zinc-600">
                              {entry.memberName && entry.memberId ? (
                                <Link
                                  href={`/members/${entry.memberId}`}
                                  className="hover:underline"
                                >
                                  {entry.memberName}
                                </Link>
                              ) : (
                                <span className="text-zinc-300">—</span>
                              )}
                            </TD>
                            <TD
                              align="right"
                              numeric
                              className={
                                dr > 0
                                  ? "font-medium text-navy-900"
                                  : "text-zinc-300"
                              }
                            >
                              {dr > 0 ? formatMoney(entry.debitAmount) : "—"}
                            </TD>
                            <TD
                              align="right"
                              numeric
                              className={
                                cr > 0
                                  ? "font-medium text-emerald-700"
                                  : "text-zinc-300"
                              }
                            >
                              {cr > 0 ? formatMoney(entry.creditAmount) : "—"}
                            </TD>
                            <TD
                              align="right"
                              numeric
                              className="font-semibold text-navy-900"
                            >
                              {formatMoney(entry.runningBalance)}{" "}
                              <span className="text-[11px] font-medium text-zinc-400">
                                {entry.balanceSide}
                              </span>
                            </TD>
                          </TR>
                        );
                      })}
                      <TR className="bg-zinc-50/70 font-semibold">
                        <TD
                          colSpan={4}
                          className="text-xs uppercase tracking-wide text-zinc-500"
                        >
                          Period total &amp; closing balance
                        </TD>
                        <TD align="right" numeric className="text-navy-900">
                          {formatMoney(acc.totalDebit)}
                        </TD>
                        <TD align="right" numeric className="text-emerald-700">
                          {formatMoney(acc.totalCredit)}
                        </TD>
                        <TD align="right" numeric className="text-navy-900">
                          {formatMoney(acc.closingBalance)}{" "}
                          <span className="text-[11px] font-medium text-zinc-400">
                            {acc.closingSide}
                          </span>
                        </TD>
                      </TR>
                    </TBody>
                  </Table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function GeneralLedgerPage() {
  return (
    <Suspense
      fallback={
        <TableCard>
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Date</TH>
                <TH>Journal Ref</TH>
                <TH>Description</TH>
                <TH>Member</TH>
                <TH align="right">Debit (Dr)</TH>
                <TH align="right">Credit (Cr)</TH>
                <TH align="right">Running Balance</TH>
              </THead>
              <TableSkeleton columns={7} rows={6} />
            </Table>
          </div>
        </TableCard>
      }
    >
      <GeneralLedgerContent />
    </Suspense>
  );
}
