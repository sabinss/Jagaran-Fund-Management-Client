"use client";

import { useCallback, useEffect, useState } from "react";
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
  Pagination,
  Select,
  Table,
  TableCard,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface JournalLine {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  memberId: string | null;
  memberNumber: number | null;
  memberCode: string | null;
  memberName: string | null;
  loanId: string | null;
  debitAmount: string;
  creditAmount: string;
}

interface JournalTransaction {
  id: string;
  journalRef?: string;
  transactionDate: string;
  description: string;
  referenceType: string | null;
  status: "POSTED" | "REVERSED";
  isReversal?: boolean;
  totalDebit: string;
  totalCredit: string;
  isBalanced: boolean;
  entries: JournalLine[];
}

interface JournalResponse {
  transactions: JournalTransaction[];
  totals: { totalDebits: string; totalCredits: string };
  total: number;
  page: number;
  limit: number;
  totalPages: number;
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
  { code: "5001", label: "5001 · Group Fund" },
];

export default function JournalEntriesPage() {
  const { hasPermission } = useAuth();
  const canRecord = hasPermission(PERMISSIONS.COLLECTIONS_RECORD);
  const [bankInterestOpen, setBankInterestOpen] = useState(false);

  const [members, setMembers] = useState<MemberOption[]>([]);
  const [memberId, setMemberId] = useState("");
  const [accountCode, setAccountCode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("POSTED");
  const [page, setPage] = useState(1);

  const [result, setResult] = useState<JournalResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPaginated<MemberOption>("/members?limit=100")
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, []);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "25");
      if (memberId) params.set("memberId", memberId);
      if (accountCode) params.set("accountCode", accountCode);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (status) params.set("status", status);

      const data = await api.get<JournalResponse>(
        `/accounting/journal-entries?${params.toString()}`,
      );
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [page, memberId, accountCode, startDate, endDate, status]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  function resetFilters() {
    setMemberId("");
    setAccountCode("");
    setStartDate("");
    setEndDate("");
    setStatus("POSTED");
    setPage(1);
  }

  const hasFilters = Boolean(
    memberId || accountCode || startDate || endDate || status !== "POSTED",
  );
  const transactions = result?.transactions ?? [];
  const totalDebits = Number(result?.totals.totalDebits ?? 0);
  const totalCredits = Number(result?.totals.totalCredits ?? 0);
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.005;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Journal Entries"
        description="Each transaction shows all of its debit and credit lines, so Dr and Cr always match"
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
        onRecorded={fetchEntries}
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Member</label>
            <Select
              value={memberId}
              onChange={(e) => {
                setMemberId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All members</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberCode ?? `#${m.memberNumber}`} — {m.fullName}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Account</label>
            <Select
              value={accountCode}
              onChange={(e) => {
                setAccountCode(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All accounts</option>
              {ACCOUNT_OPTIONS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">From date</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">To date</label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Status</label>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="POSTED">Posted</option>
              <option value="REVERSED">Reversed</option>
              <option value="">All</option>
            </Select>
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

      {result && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-xs text-zinc-500">Total Debit (Dr)</span>
              <p className="font-semibold text-navy-900 tabular-nums">{formatMoney(totalDebits)}</p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Total Credit (Cr)</span>
              <p className="font-semibold text-emerald-700 tabular-nums">{formatMoney(totalCredits)}</p>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Transactions</span>
              <p className="font-semibold text-navy-900 tabular-nums">{result.total}</p>
            </div>
          </div>
          <Badge tone={isBalanced ? "success" : "danger"} dot>
            {isBalanced ? "Balanced" : "Out of balance"}
          </Badge>
        </div>
      )}

      {loading ? (
        <TableCard>
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Account</TH>
                <TH>Member</TH>
                <TH align="right">Debit (Dr)</TH>
                <TH align="right">Credit (Cr)</TH>
              </THead>
              <TableSkeleton columns={4} rows={6} />
            </Table>
          </div>
        </TableCard>
      ) : transactions.length === 0 ? (
        <TableCard>
          <EmptyState
            icon="receipt"
            title="No journal entries found"
            description="Try adjusting the member, account, or date filters."
          />
        </TableCard>
      ) : (
        <div className="space-y-4">
          {transactions.map((tx) => (
            <Card key={tx.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/80 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-zinc-500 tabular-nums">
                    {formatDate(tx.transactionDate)}
                  </span>
                  {tx.journalRef && (
                    <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 tabular-nums">
                      {tx.journalRef}
                    </span>
                  )}
                  {tx.referenceType && (
                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
                      {tx.referenceType.replace(/_/g, " ")}
                    </span>
                  )}
                  <span className="text-sm font-semibold text-navy-900">{tx.description}</span>
                </div>
                <div className="flex items-center gap-2">
                  {tx.status === "REVERSED" && <Badge tone="danger">Reversed</Badge>}
                  <Badge tone={tx.isBalanced ? "success" : "danger"} dot>
                    {tx.isBalanced ? "Dr = Cr" : "Dr ≠ Cr"}
                  </Badge>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <THead>
                    <TH>Account</TH>
                    <TH>Member</TH>
                    <TH align="right">Debit (Dr)</TH>
                    <TH align="right">Credit (Cr)</TH>
                  </THead>
                  <TBody>
                    {tx.entries.map((line) => {
                      const dr = Number(line.debitAmount);
                      const cr = Number(line.creditAmount);
                      return (
                        <TR key={line.id}>
                          <TD>
                            <span
                              className={
                                cr > 0 && dr === 0
                                  ? "pl-6 font-medium text-navy-900"
                                  : "font-medium text-navy-900"
                              }
                            >
                              {line.accountName}
                            </span>
                            <span className="ml-1.5 text-xs text-zinc-400 tabular-nums">
                              {line.accountCode}
                            </span>
                          </TD>
                          <TD className="text-zinc-600">
                            {line.memberName ? (
                              <>
                                <span>{line.memberName}</span>
                                {line.memberCode && (
                                  <span className="ml-1.5 text-xs text-zinc-400">
                                    {line.memberCode}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-zinc-300">—</span>
                            )}
                          </TD>
                          <TD
                            align="right"
                            numeric
                            className={dr > 0 ? "font-medium text-navy-900" : "text-zinc-300"}
                          >
                            {dr > 0 ? formatMoney(dr) : "—"}
                          </TD>
                          <TD
                            align="right"
                            numeric
                            className={cr > 0 ? "font-medium text-emerald-700" : "text-zinc-300"}
                          >
                            {cr > 0 ? formatMoney(cr) : "—"}
                          </TD>
                        </TR>
                      );
                    })}
                    <TR className="bg-zinc-50/70 font-semibold">
                      <TD colSpan={2} className="text-xs uppercase tracking-wide text-zinc-500">
                        Transaction total
                      </TD>
                      <TD align="right" numeric className="text-navy-900">
                        {formatMoney(tx.totalDebit)}
                      </TD>
                      <TD align="right" numeric className="text-emerald-700">
                        {formatMoney(tx.totalCredit)}
                      </TD>
                    </TR>
                  </TBody>
                </Table>
              </div>
            </Card>
          ))}

          {result && result.totalPages > 1 && (
            <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                total={result.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
