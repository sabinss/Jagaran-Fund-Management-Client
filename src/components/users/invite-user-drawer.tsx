"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { Alert, Button, Drawer, Field, Input } from "@/components/ui";
import { RolePicker, type RoleOption } from "./role-picker";

interface CreateUserResult {
  id: string;
  name: string;
  email: string;
  activationUrl?: string;
}

export function InviteUserDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selected, setSelected] = useState<string[]>(["member"]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CreateUserResult | null>(null);
  useEffect(() => {
    if (!open) return;
    api
      .get<RoleOption[]>("/auth/roles")
      .then(setRoles)
      .catch(() => setRoles([]));
  }, [open]);

  function close() {
    setResult(null);
    setError("");
    setSelected(["member"]);
    onClose();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (selected.length === 0) {
      setError("Select at least one role.");
      return;
    }
    setSaving(true);
    const form = new FormData(e.currentTarget);
    try {
      const data = await api.post<CreateUserResult>("/auth/users", {
        name: (form.get("name") as string).trim(),
        email: (form.get("email") as string).trim(),
        roles: selected,
      });
      setResult(data);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={close}
      title={result ? "Invitation ready" : "Invite user"}
      description={
        result
          ? `${result.name} will receive an email to set a password.`
          : "Create a login and send an activation link."
      }
      footer={
        result ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="invite-user-form" loading={saving}>
              Create invitation
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-5">
          <Alert tone="success">
            Account created for <strong className="font-medium">{result.email}</strong>.
            An activation email is on its way. The link expires in 7 days.
          </Alert>
          {result.activationUrl && (
            <Field
              label="Direct invitation link"
              hint="You can also copy and send this link directly to the member."
            >
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={result.activationUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="font-mono text-xs"
                />
                <Button
                  variant="secondary"
                  icon="copy"
                  onClick={() => {
                    navigator.clipboard
                      .writeText(result.activationUrl!)
                      .catch(() => {});
                  }}
                >
                  Copy
                </Button>
              </div>
            </Field>
          )}
          <p className="text-sm text-zinc-500">
            If the email doesn&apos;t arrive, share the direct link above so they
            can activate their account and set a password.
          </p>
        </div>
      ) : (
        <form id="invite-user-form" onSubmit={handleSubmit} className="space-y-5">
          {error && <Alert>{error}</Alert>}
          <Field label="Full name" htmlFor="invite-name">
            <Input id="invite-name" name="name" required minLength={2} maxLength={50} />
          </Field>
          <Field label="Email" htmlFor="invite-email">
            <Input
              id="invite-email"
              name="email"
              type="email"
              required
              placeholder="name@example.com"
            />
          </Field>
          <Field label="Roles" hint="Permissions are the union of all selected roles.">
            <RolePicker roles={roles} selected={selected} onChange={setSelected} />
          </Field>
        </form>
      )}
    </Drawer>
  );
}
