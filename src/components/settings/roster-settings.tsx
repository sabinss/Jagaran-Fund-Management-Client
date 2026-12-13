"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  Icon,
  PageHeader,
  PageLoader,
  Select,
  useToast,
} from "@/components/ui";

interface MemberOption {
  id: string;
  memberNumber: number;
  fullName: string;
}

interface RosterEntry {
  memberId: string;
  memberNumber: number;
  fullName: string;
  sortOrder: number;
}

interface RosterData {
  entries: RosterEntry[];
  lastRosterIndex: number;
}

export function RosterSettings() {
  const toast = useToast();
  const [roster, setRoster] = useState<RosterData | null>(null);
  const [allMembers, setAllMembers] = useState<MemberOption[]>([]);
  const [entries, setEntries] = useState<RosterEntry[]>([]);
  const [addMemberId, setAddMemberId] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    const [r, m] = await Promise.all([
      api.get<RosterData>("/roster"),
      api.getPaginated<MemberOption>("/members?limit=100&status=ACTIVE"),
    ]);
    setRoster(r);
    setEntries(r.entries);
    setAllMembers(m.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!roster) return <PageLoader />;

  const inRosterIds = new Set(entries.map((e) => e.memberId));
  const available = allMembers.filter((m) => !inRosterIds.has(m.id));

  const handleAdd = () => {
    if (!addMemberId) return;
    const member = allMembers.find((m) => m.id === addMemberId);
    if (!member) return;
    setEntries([
      ...entries,
      {
        memberId: member.id,
        memberNumber: member.memberNumber,
        fullName: member.fullName,
        sortOrder: entries.length,
      },
    ]);
    setAddMemberId("");
    setDirty(true);
  };

  const handleRemove = (memberId: string) => {
    setEntries(entries.filter((e) => e.memberId !== memberId));
    setDirty(true);
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...entries];
    [updated[index - 1], updated[index]] = [updated[index]!, updated[index - 1]!];
    setEntries(updated);
    setDirty(true);
  };

  const moveDown = (index: number) => {
    if (index === entries.length - 1) return;
    const updated = [...entries];
    [updated[index], updated[index + 1]] = [updated[index + 1]!, updated[index]!];
    setEntries(updated);
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await api.put<RosterData>("/roster", {
        memberIds: entries.map((e) => e.memberId),
      });
      setRoster(result);
      setEntries(result.entries);
      setDirty(false);
      toast("Roster saved");
    } catch {
      toast("Failed to save roster");
    } finally {
      setSaving(false);
    }
  };

  const nextIndex =
    entries.length > 0
      ? (roster.lastRosterIndex + 1) % entries.length
      : -1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meeting Roster"
        description="Members in this list take turns preparing the meeting agenda."
        actions={
          <Link href="/settings">
            <Button variant="ghost" icon="arrowLeft">
              Settings
            </Button>
          </Link>
        }
      />

      <Card>
        <CardHeader title="Agenda Rotation Order" />
        <CardBody>
          {entries.length === 0 ? (
            <EmptyState
              icon="users"
              title="No members in the roster"
              description="Add members below to start the rotation."
            />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {entries.map((entry, i) => (
                <li
                  key={entry.memberId}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="w-6 text-right text-xs font-medium text-zinc-400">
                    {i + 1}.
                  </span>
                  <span className="flex-1 text-sm text-navy-900">
                    {entry.fullName}
                  </span>
                  {i === nextIndex && (
                    <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700">
                      Next
                    </span>
                  )}
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveUp(i)}
                      disabled={i === 0}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <Icon name="chevronUp" size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveDown(i)}
                      disabled={i === entries.length - 1}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <Icon name="chevronDown" size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(entry.memberId)}
                      className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex items-end gap-2">
            <Field label="Add member" className="flex-1">
              <Select
                value={addMemberId}
                onChange={(e) => setAddMemberId(e.target.value)}
              >
                <option value="">Select a member…</option>
                {available.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberNumber}. {m.fullName}
                  </option>
                ))}
              </Select>
            </Field>
            <Button
              size="sm"
              icon="plus"
              onClick={handleAdd}
              disabled={!addMemberId}
            >
              Add
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving} disabled={!dirty}>
          Save Roster
        </Button>
      </div>
    </div>
  );
}
