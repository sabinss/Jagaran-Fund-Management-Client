"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatRole } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  ActionMenu,
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  SegmentedControl,
  StatusPill,
  Table,
  TableCard,
  TableSkeleton,
  TBody,
  TD,
  TH,
  THead,
  TR,
  buttonClasses,
  useToast,
  type Tone,
} from "@/components/ui";
import { useCommandAction } from "@/components/admin/actions";
import { MemberDrawer, type MemberRecord } from "@/components/members/member-form";
import { useMemberLifecycle } from "@/components/members/member-lifecycle";

interface Member extends MemberRecord {
  user: { name: string; email: string } | null;
  /** Roles of the linked account; empty when unlinked or inactive. */
  accountRoles: string[];
}

/** Badge tone per role. Roles not listed here use a neutral badge. */
const ROLE_TONE: Record<string, Tone> = {
  president: "brand",
  treasurer: "success",
  admin: "warning",
};

/** Every role except the baseline "member", which every linked account has. */
function OfficerBadges({ roles }: { roles: string[] }) {
  const shown = roles.filter((r) => r !== "member");
  return (
    <>
      {shown.map((role) => (
        <Badge key={role} tone={ROLE_TONE[role] ?? "neutral"} className="shrink-0">
          {formatRole(role)}
        </Badge>
      ))}
    </>
  );
}

type StatusFilter = "" | "ACTIVE" | "INACTIVE" | "SUSPENDED";

export default function MembersPage() {
  const router = useRouter();
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission(PERMISSIONS.MEMBERS_CREATE);
  const canUpdate = hasPermission(PERMISSIONS.MEMBERS_UPDATE);
  const canDeactivate = hasPermission(PERMISSIONS.MEMBERS_DEACTIVATE);
  const canDelete = hasPermission(PERMISSIONS.MEMBERS_DELETE);
  const showActions = canUpdate || canDeactivate || canDelete;

  const [members, setMembers] = useState<Member[]>([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState<{ member: Member | null } | null>(null);

  const fetchMembers = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    try {
      const result = await api.getPaginated<Member>(`/members?${params}`);
      setMembers(result.data);
      setMeta(result.meta);
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const handle = setTimeout(fetchMembers, search ? 200 : 0);
    return () => clearTimeout(handle);
  }, [fetchMembers, search]);

  useCommandAction("new-member", () => setDrawer({ member: null }));

  const lifecycle = useMemberLifecycle({
    onStatusChanged: (id, status) =>
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m))),
    onDeleted: () => fetchMembers(),
  });

  return (
    <>
      <PageHeader
        title="Members"
        description={`${meta.total} member${meta.total === 1 ? "" : "s"} in the group`}
        actions={
          canCreate && (
            <>
              <Link
                href="/members/import"
                className={buttonClasses({ variant: "secondary" })}
              >
                Import CSV
              </Link>
              <Button icon="plus" onClick={() => setDrawer({ member: null })}>
                Add member
              </Button>
            </>
          )
        }
      />

      <TableCard
        toolbar={
          <>
            <div className="w-full sm:max-w-xs">
              <Input
                icon="search"
                placeholder="Search name, phone or number"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <SegmentedControl<StatusFilter>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "", label: "All" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
            />
          </>
        }
        footer={
          meta.totalPages > 1 && (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              onPageChange={setPage}
            />
          )
        }
      >
        {!loading && members.length === 0 ? (
          <EmptyState
            icon="users"
            title={search || statusFilter ? "No matching members" : "No members yet"}
            description={
              search || statusFilter
                ? "Try a different search or filter."
                : "Add your first member or import a list from CSV."
            }
            action={
              canCreate &&
              !search &&
              !statusFilter && (
                <Button icon="plus" onClick={() => setDrawer({ member: null })}>
                  Add member
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>Number</TH>
              <TH>Member</TH>
              <TH className="hidden md:table-cell">Phone</TH>
              <TH className="hidden lg:table-cell">Joined</TH>
              <TH>Status</TH>
              {showActions && <TH className="w-12" />}
            </THead>
            {loading ? (
              <TableSkeleton columns={showActions ? 6 : 5} />
            ) : (
              <TBody>
                {members.map((m) => (
                  <TR key={m.id} onClick={() => router.push(`/members/${m.id}`)}>
                    <TD numeric className="text-zinc-500">
                      {m.memberCode ?? m.memberNumber}
                    </TD>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={m.fullName} />
                        <div className="min-w-0">
                          <div className="flex min-w-0 items-center gap-2">
                            <p className="truncate font-medium text-navy-900">
                              {m.fullName}
                            </p>
                            <OfficerBadges roles={m.accountRoles ?? []} />
                          </div>
                          {m.address && (
                            <p className="truncate text-xs text-zinc-500">
                              {m.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </TD>
                    <TD numeric className="hidden text-zinc-500 md:table-cell">
                      {m.phone ?? "—"}
                    </TD>
                    <TD numeric className="hidden text-zinc-500 lg:table-cell">
                      {formatDate(m.joinDate)}
                    </TD>
                    <TD>
                      <StatusPill status={m.status} />
                    </TD>
                    {showActions && (
                      <TD align="right">
                        <ActionMenu
                          items={[
                            {
                              label: "Edit details",
                              icon: "pencil",
                              hidden: !canUpdate,
                              onSelect: () => setDrawer({ member: m }),
                            },
                            {
                              label: "Deactivate",
                              icon: "power",
                              hidden: !canDeactivate || m.status === "INACTIVE",
                              onSelect: () => lifecycle.requestStatus(m, "INACTIVE"),
                            },
                            {
                              label: "Activate",
                              icon: "power",
                              hidden: !canDeactivate || m.status !== "INACTIVE",
                              onSelect: () => lifecycle.requestStatus(m, "ACTIVE"),
                            },
                            {
                              label: "Delete",
                              icon: "trash",
                              danger: true,
                              hidden: !canDelete,
                              onSelect: () => lifecycle.requestDelete(m),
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

      <MemberDrawer
        open={drawer !== null}
        member={drawer?.member}
        onClose={() => setDrawer(null)}
        onSaved={(saved) => {
          toast(drawer?.member ? "Member updated" : `${saved.fullName} added`);
          setDrawer(null);
          fetchMembers();
        }}
      />
      {lifecycle.dialog}
    </>
  );
}
