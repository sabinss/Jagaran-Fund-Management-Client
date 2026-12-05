"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  type MeetingListItem,
  MEETING_STATUS_LABEL,
  MEETING_STATUS_TONE,
} from "@/lib/meetings";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  Table,
  TableCard,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  useToast,
  Dialog,
  Field,
  Input,
} from "@/components/ui";

interface ListResult {
  data: MeetingListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function MeetingsPage() {
  const router = useRouter();
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission(PERMISSIONS.MEETINGS_CREATE);

  const [result, setResult] = useState<ListResult | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);

  const now = new Date();
  const defaultPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const defaultDate = now.toISOString().slice(0, 10);

  const [period, setPeriod] = useState(defaultPeriod);
  const [meetingDate, setMeetingDate] = useState(defaultDate);

  const fetchMeetings = useCallback(async () => {
    try {
      const data = await api.get<ListResult>(`/meetings?page=${page}&limit=10`);
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const meeting = await api.post<{ id: string }>("/meetings", {
        period,
        meetingDate,
      });
      toast("Meeting created");
      setShowCreate(false);
      router.push(`/meetings/${meeting.id}`);
    } catch (err: any) {
      toast(err.code ?? "Failed to create meeting");
    } finally {
      setCreating(false);
    }
  };

  const meetings = result?.data ?? [];
  const totalPages = result?.totalPages ?? 1;
  const total = result?.total ?? 0;

  return (
    <>
      <PageHeader
        title="Meetings"
        description={`${total} meeting${total === 1 ? "" : "s"}`}
        actions={
          canCreate && (
            <Button icon="plus" onClick={() => setShowCreate(true)}>
              New Meeting
            </Button>
          )
        }
      />

      <TableCard
        footer={
          totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
            />
          )
        }
      >
        {!loading && meetings.length === 0 ? (
          <EmptyState
            icon="calendar"
            title="No meetings yet"
            description="Create your first monthly meeting to get started."
            action={
              canCreate && (
                <Button icon="plus" onClick={() => setShowCreate(true)}>
                  New Meeting
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Period</TH>
              <TH>Date</TH>
              <TH>Status</TH>
              <TH className="hidden md:table-cell">Attendance</TH>
              <TH className="hidden md:table-cell">Agenda</TH>
            </THead>
            {loading ? (
              <TableSkeleton columns={5} />
            ) : (
              <TBody>
                {meetings.map((m) => (
                  <TR
                    key={m.id}
                    onClick={() => router.push(`/meetings/${m.id}`)}
                  >
                    <TD className="font-medium text-navy-900">{m.period}</TD>
                    <TD className="text-zinc-500">
                      {formatDate(m.meetingDate)}
                    </TD>
                    <TD>
                      <Badge tone={MEETING_STATUS_TONE[m.status]} dot>
                        {MEETING_STATUS_LABEL[m.status]}
                      </Badge>
                    </TD>
                    <TD numeric className="hidden text-zinc-500 md:table-cell">
                      {m.totalMembers > 0
                        ? `${m.presentCount}/${m.totalMembers}`
                        : "—"}
                    </TD>
                    <TD numeric className="hidden text-zinc-500 md:table-cell">
                      {m.agendaCount > 0
                        ? `${m.agendaCount} item${m.agendaCount === 1 ? "" : "s"}`
                        : "—"}
                    </TD>
                  </TR>
                ))}
              </TBody>
            )}
          </Table>
        )}
      </TableCard>

      <Dialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="New Meeting"
      >
        <div className="space-y-4">
          <Field label="Period (YYYY-MM)">
            <Input
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="2024-01"
            />
          </Field>
          <Field label="Meeting Date">
            <Input
              type="date"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={creating}>
              Create
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
