"use client";

import { useState, type FormEvent } from "react";
import { api, ApiRequestError } from "@/lib/api";
import { Alert, Button, Drawer, Field, Input } from "@/components/ui";
import type { GroupProfile } from "./group-profile-drawer";

export function CollectionDefaultsDrawer({
  open,
  profile,
  onClose,
  onSaved,
}: {
  open: boolean;
  profile: GroupProfile;
  onClose: () => void;
  onSaved: (profile: GroupProfile) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setError("");
    onClose();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(e.currentTarget);
    const num = (key: string) => parseFloat(form.get(key) as string) || 0;

    try {
      const updated = await api.patch<GroupProfile>("/settings/group", {
        defaultDepositAmount: num("defaultDepositAmount"),
        defaultKoshAmount: num("defaultKoshAmount"),
        defaultInterestRate: num("defaultInterestRate"),
      });
      onSaved(updated);
    } catch (err) {
      setError(
        err instanceof ApiRequestError && err.status === 403
          ? "You don't have permission to change these settings."
          : err instanceof Error
            ? err.message
            : "Couldn't save collection defaults.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={close}
      title="Edit collection defaults"
      description="These values pre-fill each month's collection form."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="collection-defaults-form" loading={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="collection-defaults-form" onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Monthly deposit (Rs)" htmlFor="cd-deposit">
          <Input
            id="cd-deposit"
            name="defaultDepositAmount"
            type="number"
            min="0"
            max="99999"
            step="any"
            defaultValue={profile.defaultDepositAmount}
            required
          />
        </Field>
        <Field label="Kosh contribution (Rs)" htmlFor="cd-kosh">
          <Input
            id="cd-kosh"
            name="defaultKoshAmount"
            type="number"
            min="0"
            max="99999"
            step="any"
            defaultValue={profile.defaultKoshAmount}
            required
          />
        </Field>
        <Field label="Interest rate (%)" htmlFor="cd-interest">
          <Input
            id="cd-interest"
            name="defaultInterestRate"
            type="number"
            min="0"
            max="100"
            step="0.01"
            defaultValue={profile.defaultInterestRate}
            required
          />
        </Field>
      </form>
    </Drawer>
  );
}
