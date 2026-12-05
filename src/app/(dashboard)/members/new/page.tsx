"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, PageHeader, buttonClasses } from "@/components/ui";
import { MemberForm } from "@/components/members/member-form";

export default function NewMemberPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Add member"
        description="Register a new member of the group."
        back={{ href: "/members", label: "Members" }}
      />
      <Card>
        <div className="p-6">
          <MemberForm
            formId="new-member-form"
            onSaved={(m) => router.push(`/members/${m.id}`)}
            onSavingChange={setSaving}
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-6 py-3">
          <Link href="/members" className={buttonClasses({ variant: "secondary" })}>
            Cancel
          </Link>
          <Button type="submit" form="new-member-form" loading={saving}>
            Add member
          </Button>
        </div>
      </Card>
    </div>
  );
}
