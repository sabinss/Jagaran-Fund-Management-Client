"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney, formatDate } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  PAYMENT_METHOD_LABEL,
  type Meeting,
  type MeetingPreview,
  type ChangeRequest,
} from "@/lib/meetings";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  CardBody,
  KpiCard,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  Spinner,
  useToast,
  Dialog,
  Field,
  Textarea,
} from "@/components/ui";

export function ApprovedView({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canRecord = hasPermission(PERMISSIONS.COLLECTIONS_RECORD);
  const canManage = hasPermission(PERMISSIONS.MEETINGS_MANAGE);

  const [preview, setPreview] = useState<MeetingPreview | null>(null);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCrDialog, setShowCrDialog] = useState(false);
  const [crReason, setCrReason] = useState("");
  const [crSubmitting, setCrSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [prev, crs] = await Promise.all([
        api.get<MeetingPreview>(`/meetings/${meeting.id}/preview`),
        api.get<ChangeRequest[]>(`/meetings/${meeting.id}/change-requests`),
      ]);
      setPreview(prev);
      setChangeRequests(crs);
    } catch {
      toast("Failed to load meeting data");
    } finally {
      setLoading(false);
    }
  }, [meeting.id, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateCR = async () => {
    if (!crReason.trim()) return;
    setCrSubmitting(true);
    try {
      await api.post(`/meetings/${meeting.id}/change-requests`, {
        reason: crReason.trim(),
      });
      toast("Change request submitted");
      setCrReason("");
      setShowCrDialog(false);
      fetchData();
    } catch (err: any) {
      toast(err.code ?? "Failed to submit change request");
    } finally {
      setCrSubmitting(false);
    }
  };

  const handleApproveCR = async (crId: string) => {
    try {
      await api.post(
        `/meetings/${meeting.id}/change-requests/${crId}/approve`,
      );
      toast("Change request approved — meeting reopened for editing");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to approve change request");
    }
  };

  const handleRejectCR = async (crId: string) => {
    try {
      await api.post(
        `/meetings/${meeting.id}/change-requests/${crId}/reject`,
        { resolution: "Rejected" },
      );
      toast("Change request rejected");
      fetchData();
    } catch (err: any) {
      toast(err.code ?? "Failed to reject change request");
    }
  };

  if (loading || !preview) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Spinner size={20} />
      </div>
    );
  }

  const { totals, collections } = preview;
  const pendingCRs = changeRequests.filter((cr) => cr.status === "PENDING");

  const crTone = (s: string) =>
    s === "APPROVED" ? "success" : s === "REJECTED" ? "danger" : "warning";

  return (
    <div className="space-y-4">
      <Alert tone="success">
        Meeting approved on{" "}
        {meeting.approvedAt ? formatDate(meeting.approvedAt) : "—"}. All
        transactions have been posted to the ledger.
      </Alert>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <KpiCard label="Deposits" value={formatMoney(totals.deposits)} icon="wallet" />
        <KpiCard label="Kosh" value={formatMoney(totals.kosh)} icon="landmark" />
        <KpiCard label="Fines" value={formatMoney(totals.fines)} icon="alert" />
        <KpiCard label="Interest" value={formatMoney(totals.interest)} icon="trendingUp" />
        <KpiCard label="Grand Total" value={formatMoney(totals.grandTotal)} icon="receipt" />
      </div>

      <Card>
        <CardHeader
          title="Collection Details"
          actions={
            canRecord && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowCrDialog(true)}
              >
                Request Changes
              </Button>
            )
          }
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
              <TH className="w-24">Method</TH>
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
                  <TD>{PAYMENT_METHOD_LABEL[c.paymentMethod]}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      </Card>

      {changeRequests.length > 0 && (
        <Card>
          <CardHeader title="Change Requests" />
          <CardBody className="space-y-3">
            {changeRequests.map((cr) => (
              <div
                key={cr.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-zinc-100 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm text-navy-900">{cr.reason}</p>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={crTone(cr.status) as any}
                      dot
                    >
                      {cr.status}
                    </Badge>
                    <span className="text-xs text-zinc-400">
                      {formatDate(cr.requestedAt)}
                    </span>
                  </div>
                  {cr.resolution && (
                    <p className="text-xs text-zinc-500">
                      Resolution: {cr.resolution}
                    </p>
                  )}
                </div>
                {canManage && cr.status === "PENDING" && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="sm"
                      onClick={() => handleApproveCR(cr.id)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleRejectCR(cr.id)}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      <Dialog
        open={showCrDialog}
        onClose={() => setShowCrDialog(false)}
        title="Request Changes"
      >
        <div className="space-y-4">
          <Field label="Reason for change request">
            <Textarea
              value={crReason}
              onChange={(e) => setCrReason(e.target.value)}
              placeholder="Describe what needs to be corrected..."
              rows={3}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowCrDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateCR}
              loading={crSubmitting}
              disabled={!crReason.trim()}
            >
              Submit Request
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
