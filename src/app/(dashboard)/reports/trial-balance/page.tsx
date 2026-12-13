"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  PageHeader,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface TrialBalanceAccount {
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebit: string;
  totalCredit: string;
  balance: string;
  balanceSide: "Dr" | "Cr";
}

interface TrialBalanceResponse {
  accounts: TrialBalanceAccount[];
  totals: {
    totalDebits: string;
    totalCredits: string;
    isBalanced: boolean;
  };
}

export default function TrialBalancePage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<TrialBalanceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const qs = params.toString();
      setData(
        await api.get<TrialBalanceResponse>(
          `/accounting/trial-balance/detailed${qs ? `?${qs}` : ""}`,
        ),
      );
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const hasFilters = Boolean(startDate || endDate);

  return (
    <>
      <PageHeader
        title="Trial Balance"
        description="Per-account debit and credit totals"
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

      {data && (
        <div className="mb-4 flex items-center gap-3">
          <Badge
            tone={data.totals.isBalanced ? "success" : "danger"}
            dot
          >
            {data.totals.isBalanced ? "Balanced" : "Not balanced"}
          </Badge>
          <span className="text-sm text-zinc-500">
            Total Debits: {formatMoney(data.totals.totalDebits)} | Total
            Credits: {formatMoney(data.totals.totalCredits)}
          </span>
        </div>
      )}

      {!loading && (!data || data.accounts.length === 0) ? (
        <EmptyState
          icon="book"
          title="No data"
          description="Journal entries will appear here once recorded."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardHeader title="Account-wise Trial Balance" />
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>Account</TH>
                <TH>Code</TH>
                <TH>Type</TH>
                <TH align="right">Total Debit</TH>
                <TH align="right">Total Credit</TH>
                <TH align="right">Balance</TH>
              </THead>
              {loading ? (
                <TableSkeleton columns={6} rows={8} />
              ) : (
                <TBody>
                  {data!.accounts.map((a) => (
                    <TR key={a.accountCode}>
                      <TD className="font-medium text-navy-900">
                        {a.accountName}
                      </TD>
                      <TD numeric className="text-zinc-500">
                        {a.accountCode}
                      </TD>
                      <TD>
                        <Badge tone="neutral">{a.accountType}</Badge>
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(a.totalDebit)}
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(a.totalCredit)}
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className="font-semibold text-navy-900"
                      >
                        {formatMoney(a.balance)} {a.balanceSide}
                      </TD>
                    </TR>
                  ))}
                  <TR className="bg-zinc-50/70 font-semibold">
                    <TD
                      colSpan={3}
                      className="text-xs uppercase tracking-wide text-zinc-500"
                    >
                      Total
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(data!.totals.totalDebits)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(data!.totals.totalCredits)}
                    </TD>
                    <TD />
                  </TR>
                </TBody>
              )}
            </Table>
          </div>
        </Card>
      )}
    </>
  );
}
