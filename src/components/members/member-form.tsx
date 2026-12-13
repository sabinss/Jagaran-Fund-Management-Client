"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { generateMemberCode } from "@/lib/member-code";
import { useAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { Alert, Button, Drawer, Field, Input, Select } from "@/components/ui";

export interface MemberRecord {
  id: string;
  memberNumber: number;
  memberCode: string | null;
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
  const [fullName, setFullName] = useState(member?.fullName ?? "");
  const [sequence, setSequence] = useState<number | null>(null);
  const [sequenceReady, setSequenceReady] = useState(isEdit);
  const [defaultJoinDate] = useState(() =>
    member ? member.joinDate.slice(0, 10) : today(),
  );

  useEffect(() => {
    if (isEdit) return;
    let active = true;
    api
      .get<{ memberNumber: number }>("/members/next-number")
      .then((result) => {
        if (active) setSequence(result.memberNumber);
      })
      .catch(() => {
        if (active) setSequence(null);
      })
      .finally(() => {
        if (active) setSequenceReady(true);
      });
    return () => {
      active = false;
    };
  }, [isEdit]);

  const memberCode = isEdit
    ? (member?.memberCode ??
      (member ? generateMemberCode(member.fullName, member.memberNumber) : ""))
    : sequence !== null && fullName.trim()
      ? generateMemberCode(fullName, sequence)
      : "";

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
        saved = await api.post<MemberRecord>("/members", {
          fullName: text("fullName"),
          phone: text("phone") || undefined,
          address: text("address") || undefined,
          joinDate: text("joinDate"),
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
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Sabin Shrestha"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Member number"
          htmlFor="memberNumber"
          hint={
            isEdit
              ? "Set when the member was added."
              : sequenceReady && sequence === null
                ? "The number will be assigned when you save."
                : "Generated from the name."
          }
        >
          <Input
            id="memberNumber"
            value={memberCode}
            disabled
            readOnly
            className="tabular-nums"
            placeholder={sequenceReady ? "Type a name above" : "Loading…"}
            aria-label="Member number"
          />
        </Field>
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
          ? `Member ${member.memberCode ?? member.memberNumber}`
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
