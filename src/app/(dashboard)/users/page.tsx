"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiRequestError } from "@/lib/api";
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
} from "@/components/ui";
import { useCommandAction } from "@/components/admin/actions";
import { InviteUserDrawer } from "@/components/users/invite-user-drawer";
import { useUserLifecycle } from "@/components/users/user-lifecycle";

interface UserItem {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt: string;
  roles: string[];
}

type StatusFilter = "" | "ACTIVE" | "PENDING" | "INACTIVE";

export default function UsersPage() {
  const router = useRouter();
  const { user: me, hasPermission } = useAuth();
  const canDeactivate = hasPermission(PERMISSIONS.AUTH_DEACTIVATE_USERS);
  const canDelete = hasPermission(PERMISSIONS.AUTH_DELETE_USERS);
  const canInvite = hasPermission(PERMISSIONS.AUTH_MANAGE_USERS);
  const showActions = canDeactivate || canDelete || canInvite;

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [inviteOpen, setInviteOpen] = useState(false);

  const fetchUsers = useCallback(() => {
    api
      .get<UserItem[]>("/auth/users")
      .then((data) => {
        setUsers(data);
        setLoadError("");
      })
      .catch((err) => {
        setUsers([]);
        setLoadError(
          err instanceof ApiRequestError && err.status === 403
            ? "You don't have permission to view users."
            : "Check your connection and try again.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  function retry() {
    setLoading(true);
    fetchUsers();
  }

  useEffect(fetchUsers, [fetchUsers]);
  useCommandAction("new-user", () => setInviteOpen(true));

  const lifecycle = useUserLifecycle({
    onStatusChanged: (id, status) =>
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u))),
    onDeleted: (id) => setUsers((prev) => prev.filter((u) => u.id !== id)),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        (!statusFilter || u.status === statusFilter) &&
        (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
    );
  }, [users, search, statusFilter]);

  return (
    <>
      <PageHeader
        title="Users"
        description="People who can sign in, and what they're allowed to do."
        actions={
          <Button icon="plus" onClick={() => setInviteOpen(true)}>
            Invite user
          </Button>
        }
      />

      <TableCard
        toolbar={
          <>
            <div className="w-full sm:max-w-xs">
              <Input
                icon="search"
                placeholder="Search name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <SegmentedControl<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "", label: "All" },
                { value: "ACTIVE", label: "Active" },
                { value: "PENDING", label: "Pending" },
                { value: "INACTIVE", label: "Inactive" },
              ]}
            />
          </>
        }
      >
        {!loading && loadError ? (
          <EmptyState
            icon="alert"
            title="Couldn't load users"
            description={loadError}
            action={
              <Button variant="secondary" onClick={retry}>
                Try again
              </Button>
            }
          />
        ) : !loading && filtered.length === 0 ? (
          <EmptyState
            icon="key"
            title={users.length === 0 ? "No users yet" : "No matching users"}
            description={
              users.length === 0
                ? "Invite someone to give them a login."
                : "Try a different search or filter."
            }
          />
        ) : (
          <Table>
            <THead>
              <TH>User</TH>
              <TH>Roles</TH>
              <TH>Status</TH>
              <TH className="hidden lg:table-cell">Created</TH>
              {showActions && <TH className="w-12" />}
            </THead>
            {loading ? (
              <TableSkeleton columns={showActions ? 5 : 4} />
            ) : (
              <TBody>
                {filtered.map((u) => (
                  <TR key={u.id} onClick={() => router.push(`/users/${u.id}`)}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-navy-900">
                            {u.name}
                            {u.id === me?.id && (
                              <span className="ml-2 text-xs font-normal text-zinc-400">
                                You
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-zinc-500">{u.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map((role) => (
                          <Badge key={role} tone={role === "admin" ? "brand" : "neutral"}>
                            {formatRole(role)}
                          </Badge>
                        ))}
                      </div>
                    </TD>
                    <TD>
                      <StatusPill status={u.status} />
                    </TD>
                    <TD numeric className="hidden text-zinc-500 lg:table-cell">
                      {formatDate(u.createdAt)}
                    </TD>
                    {showActions && (
                      <TD align="right">
                        {u.id !== me?.id && (
                          <ActionMenu
                            items={[
                              {
                                label: "Generate invitation link",
                                icon: "link",
                                hidden: !canInvite || u.status !== "PENDING",
                                onSelect: () => lifecycle.generateInvitationLink(u),
                              },
                              {
                                label: "Resend invitation",
                                icon: "mail",
                                hidden: !canInvite || u.status !== "PENDING",
                                onSelect: () => lifecycle.resendInvitation(u),
                              },
                              {
                                label: "Deactivate",
                                icon: "power",
                                hidden: !canDeactivate || u.status !== "ACTIVE",
                                onSelect: () => lifecycle.requestStatus(u, "INACTIVE"),
                              },
                              {
                                label: "Activate",
                                icon: "power",
                                hidden: !canDeactivate || u.status !== "INACTIVE",
                                onSelect: () => lifecycle.requestStatus(u, "ACTIVE"),
                              },
                              {
                                label: "Delete",
                                icon: "trash",
                                danger: true,
                                hidden: !canDelete,
                                onSelect: () => lifecycle.requestDelete(u),
                              },
                            ]}
                          />
                        )}
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            )}
          </Table>
        )}
      </TableCard>

      <InviteUserDrawer
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onCreated={fetchUsers}
      />
      {lifecycle.dialog}
    </>
  );
}
