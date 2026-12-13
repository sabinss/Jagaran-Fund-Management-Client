"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  ActionMenu,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DetailList,
  Drawer,
  EmptyState,
  Field,
  Icon,
  KpiCard,
  PageLoader,
  Select,
  StatusPill,
  buttonClasses,
  useToast,
  type Tone,
} from "@/components/ui";
import { MemberDrawer, type MemberRecord } from "@/components/members/member-form";
import { useMemberLifecycle } from "@/components/members/member-lifecycle";
import { MemberLedger } from "@/components/members/member-ledger";
import { InviteMemberDialog } from "@/components/members/invite-member-dialog";
import { InvitationLinkDialog } from "@/components/users/invitation-link-dialog";

interface Relationship {
  id: string;
  relationship: string;
  relatedMemberId: string;
  relatedMember: { id: string; memberNumber: number; fullName: string };
}

interface Member extends MemberRecord {
  createdAt: string;
  user: { id: string; name: string; email: string; status?: string } | null;
  relationships?: Relationship[];
}

interface MemberOption {
  id: string;
  memberNumber: number;
  fullName: string;
}

const RELATIONS: Record<string, { label: string; tone: Tone }> = {
  spouse: { label: "Spouse", tone: "brand" },
  parent: { label: "Parent", tone: "neutral" },
  child: { label: "Child", tone: "neutral" },
  sibling: { label: "Sibling", tone: "neutral" },
};

export default function MemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission(PERMISSIONS.MEMBERS_UPDATE);
  const canDeactivate = hasPermission(PERMISSIONS.MEMBERS_DEACTIVATE);
  const canDelete = hasPermission(PERMISSIONS.MEMBERS_DELETE);
  const canViewLedger = hasPermission(PERMISSIONS.COLLECTIONS_VIEW);
  const canGenerateInvite =
    hasPermission(PERMISSIONS.AUTH_MANAGE_USERS) ||
    hasPermission(PERMISSIONS.MEMBERS_UPDATE);

  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [deposits, setDeposits] = useState<string | null>(null);
  const [activeLoans, setActiveLoans] = useState<number | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [relationOpen, setRelationOpen] = useState(false);
  const [inviteMemberOpen, setInviteMemberOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState<{
    open: boolean;
    url: string | null;
    loading: boolean;
    error: string | null;
  }>({ open: false, url: null, loading: false, error: null });

  async function handleGenerateInviteLink() {
    if (!member?.user) return;
    setInviteLink({ open: true, url: null, loading: true, error: null });
    try {
      const data = await api.post<{ activationUrl: string }>(
        `/auth/users/${member.user.id}/invitation-link`,
      );
      setInviteLink({
        open: true,
        url: data.activationUrl,
        loading: false,
        error: null,
      });
    } catch (err) {
      setInviteLink({
        open: true,
        url: null,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : "Could not generate invitation link",
      });
    }
  }

  useEffect(() => {
    api
      .get<Member>(`/members/${id}`)
      .then(setMember)
      .catch(() => setMember(null))
      .finally(() => setLoading(false));
    if (canViewLedger) {
      api
        .get<{ depositBalance: string }>(`/accounting/members/${id}/deposits`)
        .then((d) => setDeposits(d.depositBalance))
        .catch(() => setDeposits("0"));
      api
        .getPaginated<{ id: string }>(`/loans?memberId=${id}&status=DISBURSED&limit=1`)
        .then((r) => setActiveLoans(r.meta.total))
        .catch(() => setActiveLoans(0));
    }
  }, [id, canViewLedger]);

  const lifecycle = useMemberLifecycle({
    onStatusChanged: (_id, status) =>
      setMember((prev) => (prev ? { ...prev, status } : prev)),
    onDeleted: () => router.push("/members"),
  });

  async function removeRelationship(relationshipId: string) {
    try {
      const updated = await api.delete<Member>(
        `/members/${id}/relationships/${relationshipId}`,
      );
      setMember(updated);
      toast("Relationship removed");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to remove", "error");
    }
  }

  if (loading) return <PageLoader />;

  if (!member) {
    return (
      <EmptyState
        icon="users"
        title="Member not found"
        description="This member may have been deleted."
        action={
          <Link href="/members" className={buttonClasses({ variant: "secondary" })}>
            Back to members
          </Link>
        }
      />
    );
  }

  const relationships = member.relationships ?? [];

  return (
    <>
      <Link
        href="/members"
        className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-zinc-500 hover:text-navy-900"
      >
        <Icon name="chevronLeft" size={14} />
        Members
      </Link>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={member.fullName} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-navy-900">
                {member.fullName}
              </h1>
              <StatusPill status={member.status} />
            </div>
            <p className="mt-0.5 text-sm text-zinc-500 tabular-nums">
              Member {member.memberCode ?? member.memberNumber} · Joined {formatDate(member.joinDate, "long")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canGenerateInvite && !member.user && (
            <Button
              variant="secondary"
              icon="link"
              onClick={() => setInviteMemberOpen(true)}
            >
              Invitation link
            </Button>
          )}
          {canGenerateInvite && member.user?.status === "PENDING" && (
            <Button
              variant="secondary"
              icon="link"
              onClick={handleGenerateInviteLink}
            >
              Invitation link
            </Button>
          )}
          {canUpdate && (
            <Button variant="secondary" icon="pencil" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          )}
          <ActionMenu
            label="More actions"
            items={[
              {
                label: "Deactivate",
                icon: "power",
                hidden: !canDeactivate || member.status === "INACTIVE",
                onSelect: () => lifecycle.requestStatus(member, "INACTIVE"),
              },
              {
                label: "Activate",
                icon: "power",
                hidden: !canDeactivate || member.status !== "INACTIVE",
                onSelect: () => lifecycle.requestStatus(member, "ACTIVE"),
              },
              {
                label: "Delete member",
                icon: "trash",
                danger: true,
                hidden: !canDelete,
                onSelect: () => lifecycle.requestDelete(member),
              },
            ]}
          />
        </div>
      </div>

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="Savings balance"
          icon="wallet"
          loading={canViewLedger && deposits === null}
          value={canViewLedger ? formatMoney(deposits ?? 0) : "—"}
          hint={canViewLedger ? "Member deposit account" : "Requires ledger access"}
        />
        <KpiCard
          label="Active loans"
          icon="landmark"
          loading={canViewLedger && activeLoans === null}
          value={canViewLedger ? (activeLoans ?? 0) : "—"}
          hint={canViewLedger ? "Disbursed loans" : "Requires ledger access"}
        />
        <KpiCard
          label="Attendance"
          icon="calendar"
          value="—"
          hint="Available when the meetings module ships"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Details" />
          <DetailList
            items={[
              { label: "Full name", value: member.fullName },
              {
                label: "Phone",
                value: (
                  <span className="tabular-nums">{member.phone ?? "—"}</span>
                ),
              },
              { label: "Address", value: member.address ?? "—" },
              {
                label: "Join date",
                value: (
                  <span className="tabular-nums">
                    {formatDate(member.joinDate, "long")}
                  </span>
                ),
              },
              {
                label: "Linked account",
                value: member.user ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="link" size={13} className="text-zinc-400" />
                    {member.user.name}
                    <span className="text-zinc-500">· {member.user.email}</span>
                  </span>
                ) : (
                  <span className="text-zinc-500">Not linked</span>
                ),
              },
              {
                label: "Record created",
                value: (
                  <span className="tabular-nums">{formatDate(member.createdAt, "long")}</span>
                ),
              },
            ]}
          />
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Family"
            description="Related members of the group"
            actions={
              canUpdate && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="plus"
                  onClick={() => setRelationOpen(true)}
                >
                  Add
                </Button>
              )
            }
          />
          {relationships.length === 0 ? (
            <EmptyState
              icon="heart"
              title="No relationships"
              description="Link spouses, parents, children or siblings."
            />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {relationships.map((rel) => (
                <li key={rel.id} className="group flex items-center gap-3 px-5 py-3">
                  <Avatar name={rel.relatedMember.fullName} size="sm" />
                  <Link
                    href={`/members/${rel.relatedMember.id}`}
                    className="min-w-0 flex-1 truncate text-sm font-medium text-navy-900 hover:text-brand-700"
                  >
                    {rel.relatedMember.fullName}
                    <span className="ml-1.5 font-normal text-zinc-400 tabular-nums">
                      #{rel.relatedMember.memberNumber}
                    </span>
                  </Link>
                  <Badge tone={RELATIONS[rel.relationship]?.tone ?? "neutral"}>
                    {RELATIONS[rel.relationship]?.label ?? rel.relationship}
                  </Badge>
                  {canUpdate && (
                    <button
                      type="button"
                      onClick={() => removeRelationship(rel.id)}
                      title="Remove relationship"
                      aria-label="Remove relationship"
                      className="rounded-md p-1 text-zinc-300 opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus:opacity-100"
                    >
                      <Icon name="x" size={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {canViewLedger && <MemberLedger key={id} memberId={id} />}

      <MemberDrawer
        open={editOpen}
        member={member}
        onClose={() => setEditOpen(false)}
        onSaved={(saved) => {
          setMember((prev) => (prev ? { ...prev, ...saved } : prev));
          setEditOpen(false);
          toast("Member updated");
        }}
      />

      <RelationshipDrawer
        open={relationOpen}
        memberId={id}
        existing={relationships.map((r) => r.relatedMember.id)}
        onClose={() => setRelationOpen(false)}
        onSaved={(updated) => {
          setMember(updated);
          setRelationOpen(false);
          toast("Relationship added");
        }}
      />

      {lifecycle.dialog}

      <InviteMemberDialog
        open={inviteMemberOpen}
        onClose={() => setInviteMemberOpen(false)}
        memberId={member.id}
        memberName={member.fullName}
        onInvited={(user) =>
          setMember((prev) => (prev ? { ...prev, userId: user.id, user } : prev))
        }
      />

      <InvitationLinkDialog
        open={inviteLink.open}
        onClose={() => setInviteLink((prev) => ({ ...prev, open: false }))}
        userName={member.user?.name ?? member.fullName}
        email={member.user?.email}
        activationUrl={inviteLink.url}
        loading={inviteLink.loading}
        error={inviteLink.error}
      />
    </>
  );
}

function RelationshipDrawer({
  open,
  memberId,
  existing,
  onClose,
  onSaved,
}: {
  open: boolean;
  memberId: string;
  existing: string[];
  onClose: () => void;
  onSaved: (member: Member) => void;
}) {
  const [options, setOptions] = useState<MemberOption[]>([]);
  const [relatedId, setRelatedId] = useState("");
  const [type, setType] = useState("spouse");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    api
      .getPaginated<MemberOption>("/members?limit=100")
      .then((res) => setOptions(res.data.filter((m) => m.id !== memberId)))
      .catch(() => setOptions([]));
  }, [open, memberId]);

  async function save() {
    if (!relatedId) return;
    setSaving(true);
    setError("");
    try {
      const updated = await api.post<Member>(`/members/${memberId}/relationships`, {
        relatedMemberId: relatedId,
        relationship: type,
      });
      setRelatedId("");
      setType("spouse");
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add relationship");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Add relationship"
      description="The inverse relationship is created automatically."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={!relatedId}>
            Add relationship
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field label="Relationship" htmlFor="rel-type">
          <Select id="rel-type" value={type} onChange={(e) => setType(e.target.value)}>
            {Object.entries(RELATIONS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Related member"
          htmlFor="rel-member"
          hint='Adding "Parent" here creates "Child" on the other member.'
        >
          <Select
            id="rel-member"
            value={relatedId}
            onChange={(e) => setRelatedId(e.target.value)}
          >
            <option value="">Select a member…</option>
            {options
              .filter((m) => !existing.includes(m.id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.memberNumber} — {m.fullName}
                </option>
              ))}
          </Select>
        </Field>
      </div>
    </Drawer>
  );
}
