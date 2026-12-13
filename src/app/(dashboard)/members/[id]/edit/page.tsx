"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  PageLoader,
  buttonClasses,
} from "@/components/ui";
import { MemberForm, type MemberRecord } from "@/components/members/member-form";

export default function EditMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [member, setMember] = useState<MemberRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<MemberRecord>(`/members/${id}`)
      .then(setMember)
      .catch(() => setMember(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!member) {
    return <EmptyState icon="users" title="Member not found" />;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Edit member"
        description={`${member.fullName} · ${member.memberCode ?? member.memberNumber}`}
        back={{ href: `/members/${id}`, label: member.fullName }}
      />
      <Card>
        <div className="p-6">
          <MemberForm
            formId="edit-member-form"
            member={member}
            onSaved={() => router.push(`/members/${id}`)}
            onSavingChange={setSaving}
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-6 py-3">
          <Link
            href={`/members/${id}`}
            className={buttonClasses({ variant: "secondary" })}
          >
            Cancel
          </Link>
          <Button type="submit" form="edit-member-form" loading={saving}>
            Save changes
          </Button>
        </div>
      </Card>
    </div>
  );
}
