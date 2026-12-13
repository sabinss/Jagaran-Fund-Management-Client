"use client";

import { useState } from "react";
import { Alert, Button, Dialog, Input, useToast } from "@/components/ui";

export function InvitationLinkDialog({
  open,
  onClose,
  userName,
  email,
  activationUrl,
  loading = false,
  error = null,
}: {
  open: boolean;
  onClose: () => void;
  userName?: string;
  email?: string;
  activationUrl: string | null;
  loading?: boolean;
  error?: string | null;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    if (!activationUrl) return;
    try {
      await navigator.clipboard.writeText(activationUrl);
      setCopied(true);
      toast("Invitation link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy link — please select and copy it manually", "error");
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Invitation link"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {activationUrl && (
            <Button icon={copied ? "check" : "copy"} onClick={copyLink}>
              {copied ? "Copied" : "Copy link"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-3 pt-1">
        {loading ? (
          <p className="text-sm text-zinc-500">Generating invitation link…</p>
        ) : error ? (
          <Alert>{error}</Alert>
        ) : activationUrl ? (
          <>
            <p className="text-sm text-zinc-600">
              Share this link with{" "}
              <strong className="font-medium text-navy-900">
                {userName ?? "the member"}
              </strong>
              {email ? ` (${email})` : ""} so they can activate their account and
              set a password.
            </p>
            <Input
              readOnly
              value={activationUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="font-mono text-xs"
            />
            <p className="text-xs text-zinc-500">
              This link expires in 7 days and replaces any previously generated
              invitation link.
            </p>
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
