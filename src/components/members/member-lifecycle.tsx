"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface Target {
  id: string;
  fullName: string;
}

type Pending =
  | { type: "status"; member: Target; status: "ACTIVE" | "INACTIVE" }
  | { type: "delete"; member: Target };

/**
 * Activate / deactivate / soft-delete flow with confirmation. Returns
 * request functions plus the dialog element to render once.
 */
export function useMemberLifecycle({
  onStatusChanged,
  onDeleted,
}: {
  onStatusChanged: (id: string, status: "ACTIVE" | "INACTIVE") => void;
  onDeleted: (id: string) => void;
}) {
  const toast = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.type === "status") {
        await api.patch(`/members/${pending.member.id}/status`, {
          status: pending.status,
        });
        onStatusChanged(pending.member.id, pending.status);
        toast(
          pending.status === "INACTIVE"
            ? `${pending.member.fullName} deactivated`
            : `${pending.member.fullName} activated`,
        );
      } else {
        await api.delete(`/members/${pending.member.id}`);
        onDeleted(pending.member.id);
        toast(`${pending.member.fullName} deleted`);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const name = pending?.member.fullName;
  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      busy={busy}
      onConfirm={confirm}
      onCancel={() => setPending(null)}
      destructive={pending?.type === "delete"}
      title={
        pending?.type === "delete"
          ? "Delete member?"
          : pending?.status === "INACTIVE"
            ? "Deactivate member?"
            : "Activate member?"
      }
      confirmLabel={
        pending?.type === "delete"
          ? "Delete member"
          : pending?.status === "INACTIVE"
            ? "Deactivate"
            : "Activate"
      }
    >
      {pending?.type === "delete" ? (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          removed from the member list. The record and its financial history
          are kept. Members with pending or outstanding loans can&apos;t be
          deleted.
        </p>
      ) : pending?.status === "INACTIVE" ? (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          marked inactive. You can reactivate them at any time.
        </p>
      ) : (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          marked active again.
        </p>
      )}
    </ConfirmDialog>
  );

  return {
    requestStatus: (member: Target, status: "ACTIVE" | "INACTIVE") =>
      setPending({ type: "status", member, status }),
    requestDelete: (member: Target) => setPending({ type: "delete", member }),
    dialog,
  };
}
