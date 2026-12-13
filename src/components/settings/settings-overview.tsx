"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiRequestError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatMoney, formatRole } from "@/lib/format";
import { PERMISSIONS } from "@/lib/permissions";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DetailList,
  EmptyState,
  Icon,
  PageHeader,
  PageLoader,
  useToast,
} from "@/components/ui";
import { CollectionDefaultsDrawer } from "./collection-defaults-drawer";
import { GroupProfileDrawer, type GroupProfile } from "./group-profile-drawer";

interface SystemStatus {
  emailSender: string;
  accessTokenLifetime: string;
  refreshTokenLifetime: string;
  environment: string;
}

interface RoleInfo {
  name: string;
  description: string | null;
  permissions: string[];
}

function permissionLabel(code: string): { module: string; action: string } {
  const [module = "", action = ""] = code.split(":");
  return { module: module.replaceAll("_", " "), action: action.replaceAll("_", " ") };
}

export function SettingsOverview() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const canManage = hasPermission(PERMISSIONS.SETTINGS_MANAGE);
  const canManageRoster = canManage || hasPermission(PERMISSIONS.MEETINGS_MANAGE);

  const [profile, setProfile] = useState<GroupProfile | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [roles, setRoles] = useState<RoleInfo[] | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editingDefaults, setEditingDefaults] = useState(false);

  const load = useCallback(() => {
    Promise.all([
      api.get<GroupProfile>("/settings/group"),
      api.get<SystemStatus>("/settings/system"),
      api.get<RoleInfo[]>("/settings/roles"),
    ])
      .then(([p, s, r]) => {
        setProfile(p);
        setSystem(s);
        setRoles(r);
        setError("");
      })
      .catch((err) =>
        setError(
          err instanceof ApiRequestError && err.status === 403
            ? "You don't have access to settings."
            : "Couldn't load settings. Try again.",
        ),
      );
  }, []);

  useEffect(load, [load]);

  if (error) {
    return (
      <EmptyState
        icon="alert"
        title="Settings unavailable"
        description={error}
        action={
          error.includes("access") ? undefined : (
            <Button variant="secondary" onClick={load}>
              Try again
            </Button>
          )
        }
      />
    );
  }

  if (!profile || !system || !roles) return <PageLoader />;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your group's profile, how the system is set up, and who can do what."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Group profile"
            description="The group's own details."
            actions={
              canManage && (
                <Button variant="secondary" icon="pencil" onClick={() => setEditing(true)}>
                  Edit
                </Button>
              )
            }
          />
          <DetailList
            items={[
              { label: "Name", value: profile.name },
              {
                label: "Address",
                value: profile.address ?? <span className="text-zinc-400">Not set</span>,
              },
              {
                label: "Registration number",
                value: profile.registrationNumber ?? (
                  <span className="text-zinc-400">Not set</span>
                ),
              },
              {
                label: "Founded on",
                value: profile.foundedOn ? (
                  formatDate(`${profile.foundedOn}T00:00:00`, "long")
                ) : (
                  <span className="text-zinc-400">Not set</span>
                ),
              },
              {
                label: "Last updated",
                value: formatDate(profile.updatedAt, "long"),
              },
            ]}
          />
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="System"
            description="Set through server configuration, not here."
          />
          <DetailList
            items={[
              { label: "Email sender", value: system.emailSender },
              { label: "Sign-in session", value: system.accessTokenLifetime },
              { label: "Remembered for", value: system.refreshTokenLifetime },
              {
                label: "Environment",
                value: <Badge tone="neutral">{system.environment}</Badge>,
              },
            ]}
          />
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Collection Defaults"
            description="Pre-filled amounts for each month's collection."
            actions={
              canManage && (
                <Button variant="secondary" icon="pencil" onClick={() => setEditingDefaults(true)}>
                  Edit
                </Button>
              )
            }
          />
          <DetailList
            items={[
              {
                label: "Monthly deposit",
                value: `Rs ${formatMoney(profile.defaultDepositAmount)}`,
              },
              {
                label: "Kosh contribution",
                value: `Rs ${formatMoney(profile.defaultKoshAmount)}`,
              },
              {
                label: "Interest rate (Yearly)",
                value: `${profile.defaultInterestRate}% (Yearly)`,
              },
            ]}
          />
        </Card>

        {canManageRoster && (
          <Card className="lg:col-span-2">
            <CardHeader
              title="Meeting Roster"
              description="Configure agenda writing rotation."
            />
            <CardBody>
              <p className="mb-3 text-sm text-zinc-500">
                Set which members take turns preparing the meeting agenda each
                month.
              </p>
              <Link href="/settings/roster">
                <Button variant="secondary" size="sm" icon="settings">
                  Manage Roster
                </Button>
              </Link>
            </CardBody>
          </Card>
        )}

        <Card className="lg:col-span-5">
          <CardHeader
            title="Roles and permissions"
            description="What each role can do. A user gets the combined permissions of all their roles."
          />
          <div className="divide-y divide-zinc-100">
            {roles.map((role) => (
              <div key={role.name} className="grid gap-3 px-5 py-4 sm:grid-cols-3 sm:gap-4">
                <div>
                  <Badge tone={role.name === "admin" ? "brand" : "neutral"}>
                    {formatRole(role.name)}
                  </Badge>
                  {role.description && (
                    <p className="mt-1.5 text-xs text-zinc-500">{role.description}</p>
                  )}
                </div>
                <div className="col-span-2 flex flex-wrap gap-1.5">
                  {role.permissions.length === 0 ? (
                    <span className="text-xs text-zinc-500">No permissions.</span>
                  ) : (
                    role.permissions.map((code) => {
                      const { module, action } = permissionLabel(code);
                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600"
                        >
                          <Icon name="check" size={11} className="text-emerald-600" />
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
        </Card>
      </div>

      <GroupProfileDrawer
        open={editing}
        profile={profile}
        onClose={() => setEditing(false)}
        onSaved={(updated) => {
          setProfile(updated);
          setEditing(false);
          toast("Group profile saved");
        }}
      />

      <CollectionDefaultsDrawer
        open={editingDefaults}
        profile={profile}
        onClose={() => setEditingDefaults(false)}
        onSaved={(updated) => {
          setProfile(updated);
          setEditingDefaults(false);
          toast("Collection defaults saved");
        }}
      />
    </>
  );
}
