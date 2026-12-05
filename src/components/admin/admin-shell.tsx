"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, Logo, ToastProvider } from "@/components/ui";
import { CommandMenuProvider, useCommandMenu } from "./command-menu";
import { SidebarContent, useSidebarCollapsed } from "./sidebar";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <CommandMenuProvider>
        <ShellFrame>{children}</ShellFrame>
      </CommandMenuProvider>
    </ToastProvider>
  );
}

function ShellFrame({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { open: openCommandMenu } = useCommandMenu();

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-navy-800 bg-navy-950 transition-[width] duration-200 md:block",
          collapsed ? "w-[60px]" : "w-60",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-navy-950/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-navy-800 bg-navy-950">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-4 md:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
            >
              <Icon name="menu" size={18} />
            </button>
            <Link href="/dashboard">
              <Logo />
            </Link>
          </div>
          <button
            type="button"
            onClick={openCommandMenu}
            aria-label="Search"
            className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100"
          >
            <Icon name="search" size={16} />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
