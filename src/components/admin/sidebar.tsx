"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatRole } from "@/lib/format";
import { Avatar, Icon, Kbd, Logo } from "@/components/ui";
import { visibleSections, type NavItem } from "./nav";
import { useCommandMenu } from "./command-menu";

const STORAGE_KEY = "kosh:sidebar-collapsed";
const CHANGE_EVENT = "kosh:sidebar-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

/** Collapsed state persisted in localStorage, SSR-safe. */
export function useSidebarCollapsed(): [boolean, (value: boolean) => void] {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(STORAGE_KEY) === "1",
    () => false,
  );
  const setCollapsed = (value: boolean) => {
    localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  return [collapsed, setCollapsed];
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const { user, logout, hasPermission } = useAuth();
  const pathname = usePathname();
  const { open: openCommandMenu } = useCommandMenu();
  const sections = visibleSections(hasPermission);

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-14 shrink-0 items-center",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        {!collapsed && (
          <Link href="/dashboard" onClick={onNavigate}>
            <Logo />
          </Link>
        )}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-700"
          >
            <Icon name="panelLeft" size={16} />
          </button>
        )}
      </div>

      <div className={cn("pb-2", collapsed ? "px-2" : "px-3")}>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openCommandMenu();
          }}
          title="Search (⌘K)"
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-lg border border-zinc-200 bg-white text-[13px] text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-700",
            collapsed ? "justify-center" : "px-2.5",
          )}
        >
          <Icon name="search" size={14} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Search...</span>
              <Kbd>⌘K</Kbd>
            </>
          )}
        </button>
      </div>

      <nav className={cn("flex-1 overflow-y-auto pb-4", collapsed ? "px-2" : "px-3")}>
        {sections.map((section, i) => (
          <div key={section.title ?? i} className="mt-3 first:mt-1">
            {section.title &&
              (collapsed ? (
                <div className="mx-2 mb-2 border-t border-zinc-200" />
              ) : (
                <p className="mb-1 px-2.5 text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
                  {section.title}
                </p>
              ))}
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    active={pathname.startsWith(item.href)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {user && (
        <div
          className={cn(
            "flex shrink-0 items-center gap-2.5 border-t border-zinc-200 py-3",
            collapsed ? "flex-col px-2" : "px-3",
          )}
        >
          <Avatar name={user.name} />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-zinc-900">
                {user.name}
              </p>
              <p className="truncate text-xs text-zinc-500">
                {user.roles.map(formatRole).join(", ")}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-700"
          >
            <Icon name="logout" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const className = cn(
    "group flex h-8 items-center gap-2.5 rounded-lg text-[13px] font-medium transition-colors",
    collapsed ? "justify-center" : "px-2.5",
    active
      ? "bg-white text-zinc-900 ring-1 ring-zinc-200"
      : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900",
    item.soon && "cursor-default opacity-50 hover:bg-transparent hover:text-zinc-600",
  );
  const content = (
    <>
      <Icon
        name={item.icon}
        size={16}
        className={active ? "text-brand-600" : "text-zinc-400 group-hover:text-zinc-600"}
      />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.soon && (
        <span className="rounded border border-zinc-200 px-1 text-[10px] font-medium text-zinc-400">
          Soon
        </span>
      )}
    </>
  );

  if (item.soon) {
    return (
      <span
        className={className}
        title={`${item.label} (coming soon)`}
        aria-disabled="true"
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={className}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
    >
      {content}
    </Link>
  );
}
