"use client";

import { use } from "react";
import { MeetingWizard } from "@/components/meetings/meeting-wizard";

export default function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <MeetingWizard meetingId={id} />;
}
