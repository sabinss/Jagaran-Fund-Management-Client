"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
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

interface SavingsMember {
  memberId: string;
  memberNumber: number;
  fullName: string;
  savings: string;
  kosh: string;
}

interface SavingsReport {
  members: SavingsMember[];
  totals: { savings: string; kosh: string };
}

export default function SavingsReportPage() {
  const [data, setData] = useState<SavingsReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<SavingsReport>("/accounting/savings-report")
      .then(setData)
      .catch(() => setData({ members: [], totals: { savings: "0", kosh: "0" } }))
      .finally(() => setLoading(false));
  }, []);

  const totalSavings = Number(data?.totals.savings ?? 0);
  const totalKosh = Number(data?.totals.kosh ?? 0);
  const grandTotal = totalSavings + totalKosh;

  return (
    <>
      <PageHeader
        title="Savings Report"
        description="Per-member savings deposits and kosh contributions"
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

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Total Savings"
          icon="wallet"
          loading={loading}
          value={formatMoney(totalSavings)}
          hint="Member deposits (2001)"
        />
        <KpiCard
          label="Total Kosh"
          icon="heart"
          loading={loading}
          value={formatMoney(totalKosh)}
          hint="Contribution income (3002)"
        />
        <KpiCard
          label="Grand Total"
          icon="landmark"
          loading={loading}
          value={formatMoney(grandTotal)}
          hint="Savings + Kosh"
        />
      </section>

      {!loading && data?.members.length === 0 ? (
        <EmptyState
          icon="users"
          title="No savings data"
          description="Member deposits will appear here once recorded."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardHeader
            title="Member-wise Breakdown"
            description={`${data?.members.length ?? 0} members`}
          />
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>#</TH>
                <TH>Member</TH>
                <TH align="right">Savings (2001)</TH>
                <TH align="right">Kosh (3002)</TH>
                <TH align="right">Total</TH>
              </THead>
              {loading ? (
                <TableSkeleton columns={5} rows={8} />
              ) : (
                <TBody>
                  {data!.members.map((m) => (
                    <TR key={m.memberId}>
                      <TD numeric className="text-zinc-500">
                        {m.memberNumber}
                      </TD>
                      <TD className="font-medium text-navy-900">
                        {m.fullName}
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(m.savings)}
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(m.kosh)}
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className="font-semibold text-navy-900"
                      >
                        {formatMoney(Number(m.savings) + Number(m.kosh))}
                      </TD>
                    </TR>
                  ))}
                  {(data?.members.length ?? 0) > 1 && (
                    <TR className="bg-zinc-50/70 font-semibold">
                      <TD />
                      <TD className="text-xs uppercase tracking-wide text-zinc-500">
                        Total
                      </TD>
                      <TD align="right" numeric className="text-navy-900">
                        {formatMoney(totalSavings)}
                      </TD>
                      <TD align="right" numeric className="text-navy-900">
                        {formatMoney(totalKosh)}
                      </TD>
                      <TD align="right" numeric className="text-navy-900">
                        {formatMoney(grandTotal)}
                      </TD>
                    </TR>
                  )}
                </TBody>
              )}
            </Table>
          </div>
        </Card>
      )}
    </>
  );
}
