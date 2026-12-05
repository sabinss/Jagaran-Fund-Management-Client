"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { Meeting, Attendance, Collection } from "@/lib/meetings";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Input,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  useToast,
} from "@/components/ui";

interface Draft {
  memberId: string;
  deposit: string;
  kosh: string;
  fine: string;
  interest: string;
}

export function CollectionStep({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [att, col] = await Promise.all([
        api.get<Attendance[]>(`/meetings/${meeting.id}/attendance`),
        api.get<Collection[]>(`/meetings/${meeting.id}/collections`),
      ]);
      setAttendances(att);
      setCollections(col);

      const present = att.filter((a) => a.present);
      setDrafts(
        present.map((a) => {
          const existing = col.find((c) => c.memberId === a.memberId);
          return {
            memberId: a.memberId,
            deposit: existing ? existing.depositAmount : "0",
            kosh: existing ? existing.koshAmount : "0",
            fine: existing ? existing.fineAmount : "0",
            interest: existing ? existing.interestAmount : "0",
          };
        }),
      );
    } catch {
      toast("Failed to load collection data");
    } finally {
      setLoading(false);
    }
  }, [meeting.id, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateDraft = (memberId: string, field: keyof Draft, value: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.memberId === memberId ? { ...d, [field]: value } : d)),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const entries = drafts.map((d) => ({
        memberId: d.memberId,
        deposit: parseFloat(d.deposit) || 0,
        kosh: parseFloat(d.kosh) || 0,
        fine: parseFloat(d.fine) || 0,
        interest: parseFloat(d.interest) || 0,
      }));
      await api.put(`/meetings/${meeting.id}/collections`, { entries });
      toast("Collections saved");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to save collections");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Save first, then submit
      const entries = drafts.map((d) => ({
        memberId: d.memberId,
        deposit: parseFloat(d.deposit) || 0,
        kosh: parseFloat(d.kosh) || 0,
        fine: parseFloat(d.fine) || 0,
        interest: parseFloat(d.interest) || 0,
      }));
      await api.put(`/meetings/${meeting.id}/collections`, { entries });
      await api.post(`/meetings/${meeting.id}/submit-review`);
      toast("Submitted for review");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to submit for review");
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-fined absent members (read-only)
  const absentFines = collections.filter((c) => {
    const att = attendances.find((a) => a.memberId === c.memberId);
    return att && !att.present && parseFloat(c.fineAmount) > 0;
  });

  const presentMembers = attendances.filter((a) => a.present);

  if (loading) {
    return (
      <Card>
        <CardHeader title="Collection" />
        <div className="p-8 text-center text-sm text-zinc-400">Loading...</div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {meeting.status === "PENDING" && (
        <Alert tone="warning">
          This meeting was deferred. Update the collection data and re-submit.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="Collection — Present Members"
          description={`${presentMembers.length} member${presentMembers.length === 1 ? "" : "s"}`}
        />
        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TH className="w-16">No.</TH>
              <TH>Member</TH>
              <TH className="w-28">Deposit</TH>
              <TH className="w-28">Kosh</TH>
              <TH className="w-28">Fine</TH>
              <TH className="w-28">Interest</TH>
            </THead>
            <TBody>
              {drafts.map((d) => {
                const att = presentMembers.find(
                  (a) => a.memberId === d.memberId,
                );
                if (!att) return null;
                return (
                  <TR key={d.memberId}>
                    <TD numeric className="text-zinc-500">
                      {att.memberNumber}
                    </TD>
                    <TD className="font-medium text-navy-900">
                      {att.fullName}
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min="0"
                        value={d.deposit}
                        onChange={(e) =>
                          updateDraft(d.memberId, "deposit", e.target.value)
                        }
                        className="text-right"
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min="0"
                        value={d.kosh}
                        onChange={(e) =>
                          updateDraft(d.memberId, "kosh", e.target.value)
                        }
                        className="text-right"
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min="0"
                        value={d.fine}
                        onChange={(e) =>
                          updateDraft(d.memberId, "fine", e.target.value)
                        }
                        className="text-right"
                      />
                    </TD>
                    <TD>
                      <Input
                        type="number"
                        min="0"
                        value={d.interest}
                        onChange={(e) =>
                          updateDraft(d.memberId, "interest", e.target.value)
                        }
                        className="text-right"
                      />
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </div>
      </Card>

      {absentFines.length > 0 && (
        <Card>
          <CardHeader
            title="Auto-Fines — Absent Members"
            description="These fines are automatically applied for absent members"
          />
          <Table>
            <THead>
              <TH className="w-16">No.</TH>
              <TH>Member</TH>
              <TH className="w-32">Fine</TH>
              <TH>Reason</TH>
            </THead>
            <TBody>
              {absentFines.map((c) => (
                <TR key={c.id}>
                  <TD numeric className="text-zinc-500">
                    {c.memberNumber}
                  </TD>
                  <TD className="font-medium text-navy-900">{c.fullName}</TD>
                  <TD numeric>{formatMoney(c.fineAmount)}</TD>
                  <TD className="text-zinc-500">{c.fineReason ?? "—"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={handleSave} loading={saving}>
          Save Draft
        </Button>
        <Button onClick={handleSubmit} loading={submitting}>
          Submit for Review
        </Button>
      </div>
    </div>
  );
}
