import type { IconName } from "@/components/ui";
import { PERMISSIONS } from "@/lib/permissions";

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
  permission?: string;
  /** Module not built yet: shown in nav but not navigable. */
  soon?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    items: [{ label: "Overview", href: "/dashboard", icon: "dashboard" }],
  },
  {
    title: "Workspace",
    items: [
      {
        label: "Members",
        href: "/members",
        icon: "users",
        permission: PERMISSIONS.MEMBERS_VIEW,
      },
      {
        label: "Meetings",
        href: "/meetings",
        icon: "calendar",
        permission: PERMISSIONS.MEETINGS_VIEW,
        soon: true,
      },
      {
        label: "Collections",
        href: "/collections",
        icon: "receipt",
        permission: PERMISSIONS.COLLECTIONS_VIEW,
        soon: true,
      },
      {
        label: "Loans",
        href: "/loans",
        icon: "landmark",
        permission: PERMISSIONS.LOANS_VIEW,
        soon: true,
      },
      {
        label: "Reports",
        href: "/reports",
        icon: "chart",
        permission: PERMISSIONS.REPORTS_VIEW,
        soon: true,
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Users",
        href: "/users",
        icon: "key",
        permission: PERMISSIONS.AUTH_MANAGE_USERS,
      },
      {
        label: "Settings",
        href: "/settings",
        icon: "settings",
        permission: PERMISSIONS.SETTINGS_VIEW,
        soon: true,
      },
    ],
  },
];

export function visibleSections(
  hasPermission: (perm: string) => boolean,
): NavSection[] {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.permission || hasPermission(item.permission),
    ),
  })).filter((section) => section.items.length > 0);
}
