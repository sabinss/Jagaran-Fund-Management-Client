"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import type { Meeting, MeetingPreview } from "@/lib/meetings";
import {
  Button,
  Card,
  CardHeader,
  KpiCard,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  Spinner,
  useToast,
} from "@/components/ui";

export function ReviewStep({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canApprove = hasPermission(PERMISSIONS.COLLECTIONS_APPROVE);
  const [preview, setPreview] = useState<MeetingPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [deferring, setDeferring] = useState(false);

  const fetchPreview = useCallback(async () => {
    try {
      const data = await api.get<MeetingPreview>(
        `/meetings/${meeting.id}/preview`,
      );
      setPreview(data);
    } catch {
      toast("Failed to load preview");
    } finally {
      setLoading(false);
    }
  }, [meeting.id, toast]);

  useEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const handleApprove = async () => {
    setApproving(true);
    try {
      await api.post(`/meetings/${meeting.id}/approve`);
      toast("Meeting approved — transactions posted!");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to approve");
    } finally {
      setApproving(false);
    }
  };

  const handleDefer = async () => {
    setDeferring(true);
    try {
      await api.post(`/meetings/${meeting.id}/defer`);
      toast("Meeting deferred for corrections");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to defer");
    } finally {
      setDeferring(false);
    }
  };

  if (loading || !preview) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Spinner size={20} />
      </div>
    );
  }

  const { totals, collections, attendances } = preview;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <KpiCard label="Deposits" value={formatMoney(totals.deposits)} icon="wallet" />
        <KpiCard label="Kosh" value={formatMoney(totals.kosh)} icon="landmark" />
        <KpiCard label="Fines" value={formatMoney(totals.fines)} icon="alert" />
        <KpiCard label="Interest" value={formatMoney(totals.interest)} icon="trendingUp" />
        <KpiCard label="Grand Total" value={formatMoney(totals.grandTotal)} icon="receipt" />
      </div>

      <Card>
        <CardHeader
          title="Attendance Summary"
          description={`${attendances.filter((a) => a.present).length} present, ${attendances.filter((a) => !a.present).length} absent`}
        />
      </Card>

      <Card>
        <CardHeader
          title="Collection Summary"
          description={`${collections.length} member${collections.length === 1 ? "" : "s"} with entries`}
        />
        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TH className="w-16">No.</TH>
              <TH>Member</TH>
              <TH className="w-28">Deposit</TH>
              <TH className="w-28">Kosh</TH>
              <TH className="w-28">Fine</TH>
              <TH className="w-28">Interest</TH>
            </THead>
            <TBody>
              {collections.map((c) => (
                <TR key={c.id}>
                  <TD numeric className="text-zinc-500">
                    {c.memberNumber}
                  </TD>
                  <TD className="font-medium text-navy-900">{c.fullName}</TD>
                  <TD numeric>{formatMoney(c.depositAmount)}</TD>
                  <TD numeric>{formatMoney(c.koshAmount)}</TD>
                  <TD numeric>{formatMoney(c.fineAmount)}</TD>
                  <TD numeric>{formatMoney(c.interestAmount)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        {canApprove && (
          <>
            <Button
              variant="secondary"
              onClick={handleDefer}
              loading={deferring}
            >
              Defer (Needs Fixes)
            </Button>
            <Button onClick={handleApprove} loading={approving} icon="shield">
              Approve & Post Transactions
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
