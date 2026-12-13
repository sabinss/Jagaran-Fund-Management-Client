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
import { DeleteMeetingDialog } from "@/components/meetings/delete-meeting-dialog";
import {
  ActionMenu,
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  SegmentedControl,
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
  const canDelete = hasPermission(PERMISSIONS.MEETINGS_DELETE);

  const [result, setResult] = useState<ListResult | null>(null);
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"active" | "deleted">("active");
  const [toDelete, setToDelete] = useState<{ id: string; period: string } | null>(null);
  const showingDeleted = canDelete && view === "deleted";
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
      const data = await api.get<ListResult>(
        `/meetings?page=${page}&limit=10${showingDeleted ? "&deleted=true" : ""}`,
      );
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [page, showingDeleted]);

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
        description={`${total} ${showingDeleted ? "deleted " : ""}meeting${total === 1 ? "" : "s"}`}
        actions={
          <div className="flex items-center gap-2">
            {canDelete && (
              <SegmentedControl<"active" | "deleted">
                value={view}
                onChange={(next) => {
                  setView(next);
                  setPage(1);
                  setLoading(true);
                }}
                options={[
                  { value: "active", label: "Active" },
                  { value: "deleted", label: "Deleted" },
                ]}
              />
            )}
            {canCreate && !showingDeleted && (
              <Button icon="plus" onClick={() => setShowCreate(true)}>
                New Meeting
              </Button>
            )}
          </div>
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
          showingDeleted ? (
            <EmptyState
              icon="calendar"
              title="No deleted meetings"
              description="Meetings that are deleted will appear here with who deleted them and why."
            />
          ) : (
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
          )
        ) : showingDeleted ? (
          <Table>
            <THead>
              <TH>Period</TH>
              <TH>Date</TH>
              <TH>Deleted by</TH>
              <TH>Deleted on</TH>
              <TH>Reason</TH>
            </THead>
            {loading ? (
              <TableSkeleton columns={5} />
            ) : (
              <TBody>
                {meetings.map((m) => (
                  <TR key={m.id}>
                    <TD className="font-medium text-navy-900">{m.period}</TD>
                    <TD className="text-zinc-500">{formatDate(m.meetingDate)}</TD>
                    <TD className="text-zinc-700">{m.deletedByName ?? "—"}</TD>
                    <TD className="whitespace-nowrap text-zinc-500">
                      {m.deletedAt ? formatDate(m.deletedAt) : "—"}
                    </TD>
                    <TD className="text-zinc-600">
                      <span className="block max-w-md min-w-48 whitespace-normal">
                        {m.deleteReason ?? "—"}
                      </span>
                    </TD>
                  </TR>
                ))}
              </TBody>
            )}
          </Table>
        ) : (
          <Table>
            <THead>
              <TH>Period</TH>
              <TH>Date</TH>
              <TH>Status</TH>
              <TH className="hidden md:table-cell">Assignee</TH>
              <TH className="hidden md:table-cell">Attendance</TH>
              <TH className="hidden md:table-cell">Agenda</TH>
              {canDelete && <TH className="w-12" />}
            </THead>
            {loading ? (
              <TableSkeleton columns={canDelete ? 7 : 6} />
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
                    <TD className="hidden text-zinc-500 md:table-cell">
                      {m.agendaAssigneeName ?? "—"}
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
                    {canDelete && (
                      <TD align="right">
                        <ActionMenu
                          items={[
                            {
                              label: "Delete",
                              icon: "trash",
                              danger: true,
                              // Approved meetings have posted transactions: reopen via change request first.
                              hidden: m.status === "APPROVED",
                              onSelect: () => setToDelete({ id: m.id, period: m.period }),
                            },
                          ]}
                        />
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            )}
          </Table>
        )}
      </TableCard>

      <DeleteMeetingDialog
        meeting={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={() => {
          setToDelete(null);
          fetchMeetings();
        }}
      />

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
