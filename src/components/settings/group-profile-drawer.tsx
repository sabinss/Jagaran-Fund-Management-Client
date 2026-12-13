"use client";

import { useState, type FormEvent } from "react";
import { api, ApiRequestError } from "@/lib/api";
import { Alert, Button, Drawer, Field, Input } from "@/components/ui";

export interface GroupProfile {
  name: string;
  address: string | null;
  registrationNumber: string | null;
  /** YYYY-MM-DD */
  foundedOn: string | null;
  defaultFineAmount: string;
  defaultDepositAmount: string;
  defaultKoshAmount: string;
  defaultInterestRate: string;
  updatedAt: string;
}

export function GroupProfileDrawer({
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
    const text = (key: string) => (form.get(key) as string).trim();

    try {
      const updated = await api.patch<GroupProfile>("/settings/group", {
        name: text("name"),
        address: text("address"),
        registrationNumber: text("registrationNumber"),
        foundedOn: text("foundedOn") || null,
      });
      onSaved(updated);
    } catch (err) {
      setError(
        err instanceof ApiRequestError && err.status === 403
          ? "You don't have permission to change these settings."
          : err instanceof Error
            ? err.message
            : "Couldn't save the group profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={close}
      title="Edit group profile"
      description="Shown across the app. Only admins can change it."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="group-profile-form" loading={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="group-profile-form" onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Group name" htmlFor="group-name">
          <Input
            id="group-name"
            name="name"
            defaultValue={profile.name}
            required
            minLength={2}
            maxLength={120}
          />
        </Field>
        <Field label="Address" htmlFor="group-address">
          <Input
            id="group-address"
            name="address"
            defaultValue={profile.address ?? ""}
            maxLength={255}
            placeholder="Ward, town, district"
          />
        </Field>
        <Field label="Registration number" htmlFor="group-reg">
          <Input
            id="group-reg"
            name="registrationNumber"
            defaultValue={profile.registrationNumber ?? ""}
            maxLength={60}
          />
        </Field>
        <Field label="Founded on" htmlFor="group-founded">
          <Input
            id="group-founded"
            name="foundedOn"
            type="date"
            defaultValue={profile.foundedOn ?? ""}
          />
        </Field>
      </form>
    </Drawer>
  );
}
