"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button, Dialog, Field, Textarea, useToast } from "@/components/ui";

export const MIN_REASON_LENGTH = 5;

/**
 * Asks for a reason, then soft-deletes the meeting. The reason is stored on the
 * meeting and in the activity log together with who deleted it.
 */
export function DeleteMeetingDialog({
  meeting,
  onClose,
  onDeleted,
}: {
  meeting: { id: string; period: string } | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (meeting) setReason("");
  }, [meeting]);

  const trimmed = reason.trim();
  const valid = trimmed.length >= MIN_REASON_LENGTH;

  async function confirm() {
    if (!meeting || !valid) return;
    setBusy(true);
    try {
      await api.delete(`/meetings/${meeting.id}`, { reason: trimmed });
      toast(`Meeting ${meeting.period} deleted`);
      onDeleted();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete meeting", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={meeting !== null}
      onClose={busy ? () => {} : onClose}
      title="Delete meeting?"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} loading={busy} disabled={!valid}>
            Delete meeting
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm text-zinc-600">
        <p>
          <strong className="font-medium text-zinc-900">
            Meeting {meeting?.period}
          </strong>{" "}
          will be removed from the meeting list. It isn&apos;t erased: the record is
          kept, and this action is logged with your name and the reason below.
        </p>
        <Field
          label="Reason"
          htmlFor="delete-meeting-reason"
          hint={`Required, at least ${MIN_REASON_LENGTH} characters.`}
        >
          <Textarea
            id="delete-meeting-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Created for the wrong month"
            data-autofocus
          />
        </Field>
      </div>
    </Dialog>
  );
}
