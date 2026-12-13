"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatDayMonthYear, formatMoney } from "@/lib/format";
import type { Meeting, MeetingPreview, Collection } from "@/lib/meetings";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  KpiCard,
  PageHeader,
  Select,
  Table,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

interface MeetingListResult {
  data: Array<{
    id: string;
    period: string;
    meetingDate: string;
    status: string;
  }>;
  total: number;
}

export default function CollectionReportPage() {
  const [meetings, setMeetings] = useState<MeetingListResult["data"]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [preview, setPreview] = useState<MeetingPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    api
      .get<MeetingListResult>("/meetings?limit=50")
      .then((res) => {
        const approved = res.data.filter((m) => m.status === "APPROVED");
        setMeetings(approved);
        if (approved.length > 0) setSelectedId(approved[0].id);
      })
      .catch(() => setMeetings([]))
      .finally(() => setLoadingList(false));
  }, []);

  const fetchPreview = useCallback(async () => {
    if (!selectedId) {
      setPreview(null);
      return;
    }
    setLoading(true);
    try {
      setPreview(
        await api.get<MeetingPreview>(`/meetings/${selectedId}/preview`),
      );
    } catch {
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const selectedMeeting = meetings.find((m) => m.id === selectedId);
  const collections = preview?.collections ?? [];
  const totals = preview?.totals;

  return (
    <>
      <PageHeader
        title="Collection Report"
        description="Monthly meeting collection breakdown per member"
        back={{ href: "/reports", label: "Reports" }}
        actions={
          selectedId &&
          preview && (
            <Button
              variant="secondary"
              icon="file"
              onClick={() => window.print()}
            >
              Print
            </Button>
          )
        }
      />

      <Card className="mb-6 p-4 print:hidden">
        <label className="mb-1 block text-xs font-medium text-zinc-500">
          Select meeting
        </label>
        {loadingList ? (
          <div className="h-10 animate-pulse rounded-lg bg-zinc-100" />
        ) : (
          <Select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {meetings.length === 0 && (
              <option value="">No approved meetings</option>
            )}
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>
                {m.period} — {formatDayMonthYear(m.meetingDate)}
              </option>
            ))}
          </Select>
        )}
      </Card>

      {!selectedId && !loadingList && (
        <EmptyState
          icon="calendar"
          title="No approved meetings"
          description="Collection reports are available for approved meetings."
        />
      )}

      {selectedId && totals && (
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Total Collection"
            icon="wallet"
            loading={loading}
            value={formatMoney(totals.grandTotal)}
            hint={`Cash: ${formatMoney(totals.cash)} · Online: ${formatMoney(totals.online)}`}
          />
          <KpiCard
            label="Deposits"
            icon="landmark"
            loading={loading}
            value={formatMoney(totals.deposits)}
            hint="Savings collected"
          />
          <KpiCard
            label="Kosh"
            icon="heart"
            loading={loading}
            value={formatMoney(totals.kosh)}
            hint="Contributions collected"
          />
          <KpiCard
            label="Loan Repayment"
            icon="receipt"
            loading={loading}
            value={formatMoney(
              Number(totals.interest) + Number(totals.principal),
            )}
            hint={`Interest: ${formatMoney(totals.interest)} · Principal: ${formatMoney(totals.principal)}`}
          />
        </section>
      )}

      {selectedId && loading && (
        <Card className="overflow-hidden">
          <TableSkeleton columns={8} rows={8} />
        </Card>
      )}

      {selectedId && !loading && collections.length === 0 && (
        <EmptyState
          icon="users"
          title="No collections"
          description="No payments were recorded for this meeting."
        />
      )}

      {selectedId && !loading && collections.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader
            title={`Collection — ${selectedMeeting?.period ?? ""}`}
            description={`${collections.length} member${collections.length === 1 ? "" : "s"} paid`}
          />
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TH>#</TH>
                <TH>Member</TH>
                <TH align="right">Deposit</TH>
                <TH align="right">Kosh</TH>
                <TH align="right">Fine</TH>
                <TH align="right">Interest</TH>
                <TH align="right">Principal</TH>
                <TH align="right">Total</TH>
                <TH>Method</TH>
              </THead>
              <TBody>
                {collections.map((c) => {
                  const rowTotal =
                    Number(c.depositAmount) +
                    Number(c.koshAmount) +
                    Number(c.fineAmount) +
                    Number(c.interestAmount) +
                    Number(c.principalAmount);
                  return (
                    <TR key={c.id}>
                      <TD numeric className="text-zinc-500">
                        {c.memberNumber}
                      </TD>
                      <TD className="font-medium text-navy-900">
                        {c.fullName}
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(c.depositAmount)}
                      </TD>
                      <TD align="right" numeric>
                        {formatMoney(c.koshAmount)}
                      </TD>
                      <TD align="right" numeric>
                        {Number(c.fineAmount) > 0
                          ? formatMoney(c.fineAmount)
                          : "—"}
                      </TD>
                      <TD align="right" numeric>
                        {Number(c.interestAmount) > 0
                          ? formatMoney(c.interestAmount)
                          : "—"}
                      </TD>
                      <TD align="right" numeric>
                        {Number(c.principalAmount) > 0
                          ? formatMoney(c.principalAmount)
                          : "—"}
                      </TD>
                      <TD
                        align="right"
                        numeric
                        className="font-semibold text-navy-900"
                      >
                        {formatMoney(rowTotal)}
                      </TD>
                      <TD>
                        <Badge
                          tone={
                            c.paymentMethod === "CASH" ? "neutral" : "brand"
                          }
                        >
                          {c.paymentMethod}
                        </Badge>
                      </TD>
                    </TR>
                  );
                })}
                {totals && (
                  <TR className="bg-zinc-50/70 font-semibold">
                    <TD />
                    <TD className="text-xs uppercase tracking-wide text-zinc-500">
                      Total
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.deposits)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.kosh)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.fines)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.interest)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.principal)}
                    </TD>
                    <TD align="right" numeric className="text-navy-900">
                      {formatMoney(totals.grandTotal)}
                    </TD>
                    <TD />
                  </TR>
                )}
              </TBody>
            </Table>
          </div>
        </Card>
      )}
    </>
  );
}
