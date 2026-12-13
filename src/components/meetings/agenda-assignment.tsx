"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Meeting } from "@/lib/meetings";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Select,
  useToast,
} from "@/components/ui";

interface MemberOption {
  id: string;
  memberNumber: number;
  fullName: string;
}

export function AgendaAssignment({
  meeting,
  canManage,
  onUpdated,
}: {
  meeting: Meeting;
  canManage: boolean;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(async () => {
    try {
      // Paginated endpoint: getPaginated returns { data, meta }; api.get would
      // hand back the bare array, leaving `.data` undefined.
      const res = await api.getPaginated<MemberOption>(
        "/members?limit=100&status=ACTIVE",
      );
      setMembers(res.data);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (canManage) fetchMembers();
  }, [canManage, fetchMembers]);

  const handleAssign = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await api.patch(`/meetings/${meeting.id}/assign-agenda`, {
        memberId: selectedId,
      });
      toast("Agenda assignee updated");
      setEditing(false);
      onUpdated();
    } catch {
      toast("Failed to assign agenda writer");
    } finally {
      setSaving(false);
    }
  };

  if (!canManage) {
    if (meeting.agendaAssigneeName) {
      return (
        <Alert tone="info">
          Agenda writing assigned to{" "}
          <strong>{meeting.agendaAssigneeName}</strong>.
        </Alert>
      );
    }
    return null;
  }

  const hasAssignee = !!meeting.agendaAssigneeId;

  if (hasAssignee && !editing) {
    return (
      <Card>
        <CardHeader
          title="Agenda Assignee"
          actions={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSelectedId(meeting.agendaAssigneeId ?? "");
                setEditing(true);
              }}
            >
              Change
            </Button>
          }
        />
        <CardBody>
          <p className="text-sm text-zinc-700">
            Assigned to <strong>{meeting.agendaAssigneeName}</strong>
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader title="Assign Agenda Writer" />
      <CardBody className="space-y-3">
        <Field label="Member">
          <Select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">Select a member…</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberNumber}. {m.fullName}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={handleAssign}
            loading={saving}
            disabled={!selectedId}
          >
            Assign
          </Button>
          {editing && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
