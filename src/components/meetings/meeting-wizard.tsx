"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import type { Meeting, MeetingStatus } from "@/lib/meetings";
import { DeleteMeetingDialog } from "./delete-meeting-dialog";
import { MEETING_STATUS_LABEL, MEETING_STATUS_TONE } from "@/lib/meetings";
import { Badge, Button, PageHeader, Spinner, useToast } from "@/components/ui";
import { StepIndicator } from "./step-indicator";
import { AgendaStep } from "./agenda-step";
import { AttendanceStep } from "./attendance-step";
import { CollectionStep } from "./collection-step";
import { ReviewStep } from "./review-step";
import { ApprovedView } from "./approved-view";

function statusToStep(status: MeetingStatus): number {
  switch (status) {
    case "SCHEDULED":
    case "DRAFT":
      return 0;
    case "AGENDA_SET":
      return 1;
    case "ATTENDANCE_DONE":
    case "COLLECTING":
    case "PENDING":
      return 2;
    case "REVIEW":
      return 3;
    case "APPROVED":
      return 4;
  }
}

export function MeetingWizard({ meetingId }: { meetingId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const { hasPermission } = useAuth();
  const canDelete = hasPermission(PERMISSIONS.MEETINGS_DELETE);

  const fetchMeeting = useCallback(async () => {
    try {
      const data = await api.get<Meeting>(`/meetings/${meetingId}`);
      setMeeting(data);
    } catch {
      toast("Meeting not found");
      router.push("/meetings");
    } finally {
      setLoading(false);
    }
  }, [meetingId, router, toast]);

  useEffect(() => {
    fetchMeeting();
  }, [fetchMeeting]);

  if (loading || !meeting) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size={20} />
      </div>
    );
  }

  const step = statusToStep(meeting.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Meeting — ${meeting.period}`}
        description={meeting.meetingDate}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={MEETING_STATUS_TONE[meeting.status]} dot>
              {MEETING_STATUS_LABEL[meeting.status]}
            </Badge>
            {canDelete && meeting.status !== "APPROVED" && (
              <Button
                variant="secondary"
                icon="trash"
                onClick={() => setDeleting(true)}
              >
                Delete
              </Button>
            )}
            <Button
              variant="ghost"
              icon="arrowLeft"
              onClick={() => router.push("/meetings")}
            >
              Back
            </Button>
          </div>
        }
      />

      {meeting.status !== "APPROVED" && <StepIndicator current={step} />}

      {(meeting.status === "SCHEDULED" || meeting.status === "DRAFT") && (
        <AgendaStep meeting={meeting} onUpdated={fetchMeeting} />
      )}

      {meeting.status === "AGENDA_SET" && (
        <AttendanceStep meeting={meeting} onUpdated={fetchMeeting} />
      )}

      {["ATTENDANCE_DONE", "COLLECTING", "PENDING"].includes(meeting.status) && (
        <CollectionStep meeting={meeting} onUpdated={fetchMeeting} />
      )}

      {meeting.status === "REVIEW" && (
        <ReviewStep meeting={meeting} onUpdated={fetchMeeting} />
      )}

      {meeting.status === "APPROVED" && (
        <ApprovedView meeting={meeting} onUpdated={fetchMeeting} />
      )}

      <DeleteMeetingDialog
        meeting={deleting ? { id: meeting.id, period: meeting.period } : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => router.push("/meetings")}
      />
    </div>
  );
}
