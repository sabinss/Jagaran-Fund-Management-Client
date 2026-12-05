"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface Target {
  id: string;
  name: string;
}

type Pending =
  | { type: "status"; user: Target; status: "ACTIVE" | "INACTIVE" }
  | { type: "delete"; user: Target };

/** Activate / deactivate / soft-delete flow for user accounts. */
export function useUserLifecycle({
  onStatusChanged,
  onDeleted,
}: {
  onStatusChanged: (id: string, status: "ACTIVE" | "INACTIVE") => void;
  onDeleted: (id: string) => void;
}) {
  const toast = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const resending = useRef(new Set<string>());

  /** Re-send the activation email; the previously emailed link stops working. */
  async function resendInvitation(user: Target) {
    if (resending.current.has(user.id)) return;
    resending.current.add(user.id);
    try {
      await api.post(`/auth/users/${user.id}/resend-invitation`);
      toast(`New invitation sent to ${user.name}`);
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Could not resend invitation",
        "error",
      );
    } finally {
      resending.current.delete(user.id);
    }
  }

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.type === "status") {
        await api.patch(`/auth/users/${pending.user.id}/status`, {
          status: pending.status,
        });
        onStatusChanged(pending.user.id, pending.status);
        toast(
          pending.status === "INACTIVE"
            ? `${pending.user.name} deactivated`
            : `${pending.user.name} activated`,
        );
      } else {
        await api.delete(`/auth/users/${pending.user.id}`);
        onDeleted(pending.user.id);
        toast(`${pending.user.name} deleted`);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const name = pending?.user.name;
  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      busy={busy}
      onConfirm={confirm}
      onCancel={() => setPending(null)}
      destructive={pending?.type === "delete"}
      title={
        pending?.type === "delete"
          ? "Delete user?"
          : pending?.status === "INACTIVE"
            ? "Deactivate user?"
            : "Activate user?"
      }
      confirmLabel={
        pending?.type === "delete"
          ? "Delete user"
          : pending?.status === "INACTIVE"
            ? "Deactivate"
            : "Activate"
      }
    >
      {pending?.type === "delete" ? (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          signed out and removed from the user list. The record is kept and
          the email address can&apos;t be reused.
        </p>
      ) : pending?.status === "INACTIVE" ? (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          signed out and blocked from logging in until reactivated.
        </p>
      ) : (
        <p>
          <strong className="font-medium text-zinc-900">{name}</strong> will be
          able to log in again.
        </p>
      )}
    </ConfirmDialog>
  );

  return {
    requestStatus: (user: Target, status: "ACTIVE" | "INACTIVE") =>
      setPending({ type: "status", user, status }),
    requestDelete: (user: Target) => setPending({ type: "delete", user }),
    resendInvitation,
    dialog,
  };
}
