"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { Alert, Button, Drawer, Field, Input, Select } from "@/components/ui";

export interface MemberRecord {
  id: string;
  memberNumber: number;
  fullName: string;
  phone: string | null;
  address: string | null;
  joinDate: string;
  status: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Create/edit form. Render inside a <Drawer> (see MemberDrawer) or a page;
 * submit buttons can live outside the form via `form={formId}`.
 */
export function MemberForm({
  formId,
  member,
  onSaved,
  onSavingChange,
}: {
  formId: string;
  member?: MemberRecord | null;
  onSaved: (member: MemberRecord) => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { hasPermission } = useAuth();
  const canChangeStatus = hasPermission(PERMISSIONS.MEMBERS_DEACTIVATE);
  const isEdit = Boolean(member);
  const [error, setError] = useState("");
  const [defaultJoinDate] = useState(() =>
    member ? member.joinDate.slice(0, 10) : today(),
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    onSavingChange?.(true);
    const form = new FormData(e.currentTarget);
    const text = (key: string) => ((form.get(key) as string) ?? "").trim();

    try {
      let saved: MemberRecord;
      if (member) {
        saved = await api.patch<MemberRecord>(`/members/${member.id}`, {
          fullName: text("fullName"),
          phone: text("phone") || null,
          address: text("address") || null,
          joinDate: text("joinDate"),
          ...(canChangeStatus ? { status: text("status") } : {}),
        });
      } else {
        const memberNumber = text("memberNumber");
        saved = await api.post<MemberRecord>("/members", {
          fullName: text("fullName"),
          phone: text("phone") || undefined,
          address: text("address") || undefined,
          joinDate: text("joinDate"),
          memberNumber: memberNumber ? parseInt(memberNumber, 10) : undefined,
        });
      }
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save member");
    } finally {
      onSavingChange?.(false);
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5">
      {error && <Alert>{error}</Alert>}

      <Field label="Full name" htmlFor="fullName">
        <Input
          id="fullName"
          name="fullName"
          required
          minLength={2}
          maxLength={100}
          defaultValue={member?.fullName}
          placeholder="e.g. Test Member 001"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        {!isEdit && (
          <Field
            label="Member number"
            htmlFor="memberNumber"
            optional
            hint="Leave blank to assign the next number."
          >
            <Input
              id="memberNumber"
              name="memberNumber"
              type="number"
              min={1}
              className="tabular-nums"
              placeholder="Auto"
            />
          </Field>
        )}
        <Field label="Join date" htmlFor="joinDate">
          <Input
            id="joinDate"
            name="joinDate"
            type="date"
            required
            defaultValue={defaultJoinDate}
            className="tabular-nums"
          />
        </Field>
        {isEdit && (
          <Field
            label="Status"
            htmlFor="status"
            hint={canChangeStatus ? undefined : "You don't have permission to change status."}
          >
            <Select
              id="status"
              name="status"
              defaultValue={member?.status}
              disabled={!canChangeStatus}
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </Select>
          </Field>
        )}
      </div>

      <Field label="Phone" htmlFor="phone" optional>
        <Input
          id="phone"
          name="phone"
          type="tel"
          maxLength={20}
          defaultValue={member?.phone ?? ""}
          className="tabular-nums"
        />
      </Field>

      <Field label="Address" htmlFor="address" optional>
        <Input
          id="address"
          name="address"
          maxLength={255}
          defaultValue={member?.address ?? ""}
        />
      </Field>
    </form>
  );
}

export function MemberDrawer({
  open,
  member,
  onClose,
  onSaved,
}: {
  open: boolean;
  member?: MemberRecord | null;
  onClose: () => void;
  onSaved: (member: MemberRecord) => void;
}) {
  const [saving, setSaving] = useState(false);
  const formId = "member-drawer-form";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={member ? "Edit member" : "Add member"}
      description={
        member
          ? `Member #${member.memberNumber}`
          : "Register a new member of the group."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {member ? "Save changes" : "Add member"}
          </Button>
        </>
      }
    >
      <MemberForm
        key={member?.id ?? "new"}
        formId={formId}
        member={member}
        onSaved={onSaved}
        onSavingChange={setSaving}
      />
    </Drawer>
  );
}
