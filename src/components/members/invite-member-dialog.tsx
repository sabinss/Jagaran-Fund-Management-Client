"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Dialog, Field, Input, useToast } from "@/components/ui";

interface InviteResult {
  userId: string;
  name: string;
  email: string;
  activationUrl: string;
  expiresInDays: number;
}

export function InviteMemberDialog({
  open,
  onClose,
  memberId,
  memberName,
  onInvited,
}: {
  open: boolean;
  onClose: () => void;
  memberId: string;
  memberName: string;
  onInvited: (user: { id: string; name: string; email: string; status: string }) => void;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState(false);

  function handleClose() {
    setEmail("");
    setError(null);
    setResult(null);
    setCopied(false);
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter the member's email address.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.post<InviteResult>(`/members/${memberId}/invite`, {
        email: trimmed,
      });
      setResult(data);
      onInvited({
        id: data.userId,
        name: data.name,
        email: data.email,
        status: "PENDING",
      });
      toast("Invitation link created");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate invitation link",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.activationUrl);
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
      onClose={handleClose}
      title={result ? "Invitation link ready" : "Generate invitation link"}
      footer={
        result ? (
          <>
            <Button variant="secondary" onClick={handleClose}>
              Done
            </Button>
            <Button icon={copied ? "check" : "copy"} onClick={copyLink}>
              {copied ? "Copied" : "Copy link"}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="invite-member-form"
              loading={submitting}
            >
              Generate link
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-3 pt-1">
          <Alert tone="success">
            Login account created for{" "}
            <strong className="font-medium">{result.email}</strong>. Share this
            link with <strong className="font-medium">{memberName}</strong> so
            they can activate their account and set a password.
          </Alert>
          <Input
            readOnly
            value={result.activationUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono text-xs"
          />
          <p className="text-xs text-zinc-500">
            This link expires in {result.expiresInDays} days. Once activated,
            both the login and member status will automatically become Active.
          </p>
        </div>
      ) : (
        <form
          id="invite-member-form"
          onSubmit={handleSubmit}
          className="space-y-4 pt-1"
        >
          <p className="text-sm text-zinc-600">
            Create a login account for{" "}
            <strong className="font-medium text-navy-900">{memberName}</strong>{" "}
            and generate a copyable activation link so they can set their
            password.
          </p>
          {error && <Alert>{error}</Alert>}
          <Field label="Member email" htmlFor="member-invite-email">
            <Input
              id="member-invite-email"
              type="email"
              required
              placeholder="member@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
        </form>
      )}
    </Dialog>
  );
}
