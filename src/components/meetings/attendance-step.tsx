"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Meeting, Attendance } from "@/lib/meetings";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  CardBody,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  useToast,
} from "@/components/ui";

export function AttendanceStep({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const fetchAttendances = useCallback(async () => {
    try {
      const data = await api.get<Attendance[]>(
        `/meetings/${meeting.id}/attendance`,
      );
      if (data.length > 0) {
        setAttendances(data);
      } else {
        // No attendance records yet — load all active members defaulting to present
        const members = await api.get<
          Array<{ id: string; memberNumber: number; fullName: string }>
        >("/members?limit=100&status=ACTIVE");
        setAttendances(
          (Array.isArray(members) ? members : (members as any).data ?? []).map(
            (m: any) => ({
              memberId: m.id,
              memberNumber: m.memberNumber,
              fullName: m.fullName,
              present: true,
            }),
          ),
        );
      }
    } catch {
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  }, [meeting.id]);

  useEffect(() => {
    fetchAttendances();
  }, [fetchAttendances]);

  const togglePresent = (memberId: string) => {
    setAttendances((prev) =>
      prev.map((a) =>
        a.memberId === memberId ? { ...a, present: !a.present } : a,
      ),
    );
  };

  const markAllPresent = () => {
    setAttendances((prev) => prev.map((a) => ({ ...a, present: true })));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = attendances.map((a) => ({
        memberId: a.memberId,
        present: a.present,
      }));
      await api.put(`/meetings/${meeting.id}/attendance`, { records });
      toast("Attendance saved");
    } catch (err: any) {
      toast(err.code ?? "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    setFinalizing(true);
    try {
      // Save first, then finalize
      const records = attendances.map((a) => ({
        memberId: a.memberId,
        present: a.present,
      }));
      await api.put(`/meetings/${meeting.id}/attendance`, { records });
      const result = await api.post<{
        meeting: Meeting;
        autoFines: number;
        fineAmount: string;
      }>(`/meetings/${meeting.id}/finalize-attendance`);
      if (result.autoFines > 0) {
        toast(
          `Attendance finalized. ${result.autoFines} auto-fine${result.autoFines === 1 ? "" : "s"} of Rs ${result.fineAmount} staged.`,
        );
      } else {
        toast("Attendance finalized — all present!");
      }
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to finalize attendance");
    } finally {
      setFinalizing(false);
    }
  };

  const presentCount = attendances.filter((a) => a.present).length;
  const absentCount = attendances.length - presentCount;

  return (
    <div className="space-y-4">
      {absentCount > 0 && (
        <Alert tone="warning">
          {absentCount} member{absentCount === 1 ? "" : "s"} marked absent will
          receive an auto-fine when attendance is finalized.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="Attendance"
          description={
            attendances.length > 0
              ? `${presentCount} present, ${absentCount} absent`
              : "Loading..."
          }
          actions={
            <Button size="sm" variant="secondary" onClick={markAllPresent}>
              Mark All Present
            </Button>
          }
        />
        <Table>
          <THead>
            <TH className="w-16">No.</TH>
            <TH>Member</TH>
            <TH className="w-32 text-center">
              Present
            </TH>
          </THead>
          <TBody>
            {attendances.map((a) => (
              <TR key={a.memberId}>
                <TD numeric className="text-zinc-500">
                  {a.memberNumber}
                </TD>
                <TD className="font-medium text-navy-900">{a.fullName}</TD>
                <TD className="text-center">
                  <button
                    type="button"
                    onClick={() => togglePresent(a.memberId)}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 transition-colors ${
                      a.present
                        ? "border-emerald-500 bg-emerald-50 text-emerald-600"
                        : "border-zinc-200 bg-white text-zinc-300 hover:border-zinc-300"
                    }`}
                  >
                    {a.present && (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={handleSave} loading={saving}>
          Save Draft
        </Button>
        <Button
          onClick={handleFinalize}
          loading={finalizing}
          disabled={attendances.length === 0}
        >
          Finalize Attendance & Continue
        </Button>
      </div>
    </div>
  );
}
