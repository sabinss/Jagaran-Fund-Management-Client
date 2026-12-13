"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { PERMISSIONS } from "@/lib/permissions";
import { Icon, Kbd, Spinner, type IconName } from "@/components/ui";
import { visibleSections } from "./nav";
import { requestAction } from "./actions";

interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: IconName;
  keywords?: string;
  run: () => void;
}

interface MemberHit {
  id: string;
  memberNumber: number;
  memberCode: string | null;
  fullName: string;
}

const CommandMenuContext = createContext<{ open: () => void } | null>(null);

export function useCommandMenu() {
  const ctx = useContext(CommandMenuContext);
  if (!ctx) throw new Error("useCommandMenu must be used within CommandMenuProvider");
  return ctx;
}

export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(() => ({ open: () => setIsOpen(true) }), []);

  return (
    <CommandMenuContext value={value}>
      {children}
      {isOpen && <CommandPalette onClose={() => setIsOpen(false)} />}
    </CommandMenuContext>
  );
}

const NO_HITS: MemberHit[] = [];

function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { hasPermission, logout } = useAuth();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [memberHits, setMemberHits] = useState<{
    query: string;
    data: MemberHit[];
  }>({ query: "", data: [] });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const canSearchMembers = hasPermission(PERMISSIONS.MEMBERS_VIEW);
  const memberQuery = canSearchMembers ? query.trim() : "";
  const searchesMembers = memberQuery.length >= 2;
  const searching = searchesMembers && memberHits.query !== memberQuery;
  const members =
    searchesMembers && memberHits.query === memberQuery
      ? memberHits.data
      : NO_HITS;

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  const staticCommands = useMemo<Command[]>(() => {
    const nav = visibleSections(hasPermission)
      .flatMap((s) => s.items)
      .filter((item) => !item.soon)
      .map<Command>((item) => ({
        id: `nav:${item.href}`,
        group: "Navigate",
        label: item.label,
        icon: item.icon,
        run: () => go(item.href),
      }));

    const actions: Command[] = [];
    if (hasPermission(PERMISSIONS.MEMBERS_CREATE)) {
      actions.push(
        {
          id: "action:new-member",
          group: "Actions",
          label: "Add member",
          icon: "userPlus",
          keywords: "create new member",
          run: () => {
            go("/members");
            requestAction("new-member");
          },
        },
        {
          id: "action:import",
          group: "Actions",
          label: "Import members from CSV",
          icon: "upload",
          keywords: "csv bulk upload",
          run: () => go("/members/import"),
        },
      );
    }
    if (hasPermission(PERMISSIONS.AUTH_MANAGE_USERS)) {
      actions.push({
        id: "action:new-user",
        group: "Actions",
        label: "Invite user",
        icon: "key",
        keywords: "create new user account login",
        run: () => {
          go("/users");
          requestAction("new-user");
        },
      });
    }
    actions.push({
      id: "action:logout",
      group: "Actions",
      label: "Sign out",
      icon: "logout",
      keywords: "logout exit",
      run: () => {
        onClose();
        logout();
      },
    });
    return [...nav, ...actions];
  }, [go, hasPermission, logout, onClose]);

  useEffect(() => {
    if (!searchesMembers) return;
    let cancelled = false;
    const handle = setTimeout(() => {
      api
        .getPaginated<MemberHit>(
          `/members?limit=5&search=${encodeURIComponent(memberQuery)}`,
        )
        .then((res) => res.data)
        .catch(() => [])
        .then((data) => {
          if (!cancelled) setMemberHits({ query: memberQuery, data });
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [memberQuery, searchesMembers]);

  const results = useMemo<Command[]>(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? staticCommands.filter((c) =>
          `${c.label} ${c.keywords ?? ""}`.toLowerCase().includes(q),
        )
      : staticCommands;
    const memberCommands = members.map<Command>((m) => ({
      id: `member:${m.id}`,
      group: "Members",
      label: m.fullName,
      hint: m.memberCode ?? `#${m.memberNumber}`,
      icon: "user",
      run: () => go(`/members/${m.id}`),
    }));
    return [...memberCommands, ...filtered];
  }, [query, staticCommands, members, go]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    inputRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(
        (activeIndex - 1 + results.length) % Math.max(results.length, 1),
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[activeIndex]?.run();
    } else if (e.key === "Escape") {
      onClose();
    }
  }

  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-[55] flex items-start justify-center p-4 pt-[12vh]">
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/30 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        className="relative w-full max-w-xl animate-pop-in overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-950/15"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-zinc-200 px-4">
          <Icon name="search" size={16} className="text-zinc-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder={
              canSearchMembers
                ? "Search members, pages and actions..."
                : "Search pages and actions..."
            }
            className="h-12 flex-1 bg-transparent text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
          />
          {searching && <Spinner size={14} className="text-zinc-400" />}
          <Kbd>Esc</Kbd>
        </div>

        <div
          ref={listRef}
          id="command-list"
          role="listbox"
          className="max-h-[min(60vh,380px)] overflow-y-auto p-1.5"
        >
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-zinc-500">
              {searching
                ? "Searching members..."
                : <>No results for &ldquo;{query}&rdquo;</>}
            </p>
          ) : (
            results.map((cmd, index) => {
              const header = cmd.group !== lastGroup ? cmd.group : null;
              lastGroup = cmd.group;
              return (
                <div key={cmd.id}>
                  {header && (
                    <p className="px-2.5 pt-2.5 pb-1 text-[11px] font-medium tracking-wide text-zinc-400 uppercase">
                      {header}
                    </p>
                  )}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    data-index={index}
                    onMouseMove={() => setActive(index)}
                    onClick={cmd.run}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm",
                      index === activeIndex
                        ? "bg-zinc-100 text-zinc-900"
                        : "text-zinc-700",
                    )}
                  >
                    <Icon name={cmd.icon} size={16} className="text-zinc-500" />
                    <span className="flex-1 truncate">{cmd.label}</span>
                    {cmd.hint && (
                      <span className="text-xs text-zinc-400 tabular-nums">
                        {cmd.hint}
                      </span>
                    )}
                    {index === activeIndex && (
                      <Icon name="enter" size={14} className="text-zinc-400" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-zinc-200 bg-zinc-50/60 px-4 py-2 text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> to navigate
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd> to select
          </span>
        </div>
      </div>
    </div>
  );
}
