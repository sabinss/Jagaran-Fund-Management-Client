export type MeetingStatus =
  | "DRAFT"
  | "AGENDA_SET"
  | "ATTENDANCE_DONE"
  | "COLLECTING"
  | "REVIEW"
  | "APPROVED"
  | "PENDING";

export type ChangeRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface MeetingListItem {
  id: string;
  period: string;
  meetingDate: string;
  status: MeetingStatus;
  createdAt: string;
  agendaCount: number;
  presentCount: number;
  totalMembers: number;
}

export interface AgendaItem {
  id: string;
  sortOrder: number;
  title: string;
  description: string | null;
}

export interface Meeting {
  id: string;
  period: string;
  meetingDate: string;
  status: MeetingStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  approvalVersion: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  agendaItems: AgendaItem[];
  attendanceSummary: { total: number; present: number; absent: number } | null;
}

export interface Attendance {
  memberId: string;
  memberNumber: number;
  fullName: string;
  present: boolean;
}

export interface Collection {
  id: string;
  memberId: string;
  memberNumber: number;
  fullName: string;
  depositAmount: string;
  koshAmount: string;
  fineAmount: string;
  fineReason: string | null;
  interestAmount: string;
  loanId: string | null;
}

export interface MeetingPreview {
  meeting: Meeting;
  attendances: Attendance[];
  collections: Collection[];
  totals: {
    deposits: string;
    kosh: string;
    fines: string;
    interest: string;
    grandTotal: string;
  };
}

export interface ChangeRequest {
  id: string;
  meetingId: string;
  reason: string;
  status: ChangeRequestStatus;
  requestedBy: string;
  requestedAt: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  resolution: string | null;
}

export const MEETING_STATUS_LABEL: Record<MeetingStatus, string> = {
  DRAFT: "Draft",
  AGENDA_SET: "Agenda Set",
  ATTENDANCE_DONE: "Attendance Done",
  COLLECTING: "Collecting",
  REVIEW: "In Review",
  APPROVED: "Approved",
  PENDING: "Pending",
};

export const MEETING_STATUS_TONE: Record<MeetingStatus, "neutral" | "brand" | "warning" | "success" | "danger"> = {
  DRAFT: "neutral",
  AGENDA_SET: "brand",
  ATTENDANCE_DONE: "brand",
  COLLECTING: "warning",
  REVIEW: "warning",
  APPROVED: "success",
  PENDING: "danger",
};
