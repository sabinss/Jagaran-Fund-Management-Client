"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatRole } from "@/lib/format";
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
  Icon,
  PageLoader,
  StatusPill,
  buttonClasses,
  useToast,
} from "@/components/ui";
import { RolePicker, type RoleOption } from "@/components/users/role-picker";
import { useUserLifecycle } from "@/components/users/user-lifecycle";

interface UserDetail {
  id: string;
  name: string;
  email: string;
  status: string;
  roles: string[];
  permissions: string[];
  rolePermissions: Array<{ name: string; permissions: string[] }>;
}

/** "members:view" -> { module: "members", action: "view" } formatted for display. */
function permissionLabel(code: string): { module: string; action: string } {
  const [module = "", action = ""] = code.split(":");
  return {
    module: module.replaceAll("_", " "),
    action: action.replaceAll("_", " "),
  };
}

export default function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const { user: me, hasPermission } = useAuth();
  const canManageRoles = hasPermission(PERMISSIONS.AUTH_MANAGE_ROLES);
  const canDeactivate = hasPermission(PERMISSIONS.AUTH_DEACTIVATE_USERS);
  const canDelete = hasPermission(PERMISSIONS.AUTH_DELETE_USERS);
  const canInvite = hasPermission(PERMISSIONS.AUTH_MANAGE_USERS);
  const isSelf = me?.id === id;

  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [rolesOpen, setRolesOpen] = useState(false);

  useEffect(() => {
    api
      .get<UserDetail>(`/auth/users/${id}`)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [id]);

  const lifecycle = useUserLifecycle({
    onStatusChanged: (_id, status) =>
      setUser((prev) => (prev ? { ...prev, status } : prev)),
    onDeleted: () => router.push("/users"),
  });

  const permissionsByModule = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const perm of user?.permissions ?? []) {
      const [module = "", action = ""] = perm.split(":");
      groups.set(module, [...(groups.get(module) ?? []), action]);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [user]);

  if (loading) return <PageLoader />;
  if (!user) {
    return (
      <EmptyState
        icon="key"
        title="User not found"
        description="This user may have been deleted."
        action={
          <Link href="/users" className={buttonClasses({ variant: "secondary" })}>
            Back to users
          </Link>
        }
      />
    );
  }

  return (
    <>
      <Link
        href="/users"
        className="mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-zinc-500 hover:text-navy-900"
      >
        <Icon name="chevronLeft" size={14} />
        Users
      </Link>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} size="lg" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-navy-900">
                {user.name}
              </h1>
              <StatusPill status={user.status} />
            </div>
            <p className="mt-0.5 text-sm text-zinc-500">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canManageRoles && (
            <Button variant="secondary" icon="shield" onClick={() => setRolesOpen(true)}>
              Edit roles
            </Button>
          )}
          {!isSelf && (
            <ActionMenu
              label="More actions"
              items={[
                {
                  label: "Generate invitation link",
                  icon: "link",
                  hidden: !canInvite || user.status !== "PENDING",
                  onSelect: () => lifecycle.generateInvitationLink(user),
                },
                {
                  label: "Resend invitation",
                  icon: "mail",
                  hidden: !canInvite || user.status !== "PENDING",
                  onSelect: () => lifecycle.resendInvitation(user),
                },
                {
                  label: "Deactivate",
                  icon: "power",
                  hidden: !canDeactivate || user.status !== "ACTIVE",
                  onSelect: () => lifecycle.requestStatus(user, "INACTIVE"),
                },
                {
                  label: "Activate",
                  icon: "power",
                  hidden: !canDeactivate || user.status !== "INACTIVE",
                  onSelect: () => lifecycle.requestStatus(user, "ACTIVE"),
                },
                {
                  label: "Delete user",
                  icon: "trash",
                  danger: true,
                  hidden: !canDelete,
                  onSelect: () => lifecycle.requestDelete(user),
                },
              ]}
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Account" />
          <DetailList
            items={[
              { label: "Name", value: user.name },
              { label: "Email", value: user.email },
              { label: "Status", value: <StatusPill status={user.status} /> },
              {
                label: "Roles",
                value: (
                  <div className="flex flex-wrap gap-1">
                    {user.roles.map((role) => (
                      <Badge key={role} tone={role === "admin" ? "brand" : "neutral"}>
                        {formatRole(role)}
                      </Badge>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Effective permissions"
            description="Derived from the user's roles."
          />
          <div className="divide-y divide-zinc-100">
            {permissionsByModule.map(([module, actions]) => (
              <div key={module} className="grid grid-cols-3 gap-4 px-5 py-3">
                <p className="text-sm font-medium text-navy-900 capitalize">{module}</p>
                <div className="col-span-2 flex flex-wrap gap-1.5">
                  {actions.map((action) => (
                    <span
                      key={action}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600"
                    >
                      <Icon name="check" size={11} className="text-emerald-600" />
                      {action.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Permissions by role"
          description="What each assigned role grants. The effective permissions above are the combined set."
        />
        {user.rolePermissions.length === 0 ? (
          <EmptyState
            icon="shield"
            title="No roles assigned"
            description="Assign a role to give this user access."
          />
        ) : (
          <div className="divide-y divide-zinc-100">
            {user.rolePermissions.map((role) => (
              <div
                key={role.name}
                className="grid gap-3 px-5 py-4 sm:grid-cols-3 sm:gap-4"
              >
                <div>
                  <Badge tone={role.name === "admin" ? "brand" : "neutral"}>
                    {formatRole(role.name)}
                  </Badge>
                  <p className="mt-1.5 text-xs text-zinc-500">
                    {role.permissions.length}{" "}
                    {role.permissions.length === 1 ? "permission" : "permissions"}
                  </p>
                </div>
                <div className="col-span-2 flex flex-wrap gap-1.5">
                  {role.permissions.length === 0 ? (
                    <span className="text-xs text-zinc-500">
                      This role grants no permissions.
                    </span>
                  ) : (
                    role.permissions.map((code) => {
                      const { module, action } = permissionLabel(code);
                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600"
                        >
                          <span className="capitalize">{module}</span>
                          <span className="text-zinc-400">·</span>
                          {action}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <RolesDrawer
        open={rolesOpen}
        user={user}
        onClose={() => setRolesOpen(false)}
        onSaved={(updated) => {
          setUser(updated);
          setRolesOpen(false);
          toast("Roles updated");
        }}
      />
      {lifecycle.dialog}
    </>
  );
}

function RolesDrawer({
  open,
  user,
  onClose,
  onSaved,
}: {
  open: boolean;
  user: UserDetail;
  onClose: () => void;
  onSaved: (user: UserDetail) => void;
}) {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selected, setSelected] = useState<string[]>(user.roles);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    api
      .get<RoleOption[]>("/auth/roles")
      .then(setRoles)
      .catch(() => setRoles([]));
  }, [open]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const updated = await api.patch<UserDetail>(`/auth/users/${user.id}/roles`, {
        roles: selected,
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update roles");
    } finally {
      setSaving(false);
    }
  }

  function close() {
    setSelected(user.roles);
    setError("");
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={close}
      title="Edit roles"
      description={user.name}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={selected.length === 0}>
            Save roles
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <RolePicker roles={roles} selected={selected} onChange={setSelected} />
        <p className="text-xs text-zinc-500">
          Role changes apply the next time this user signs in.
        </p>
      </div>
    </Drawer>
  );
}
