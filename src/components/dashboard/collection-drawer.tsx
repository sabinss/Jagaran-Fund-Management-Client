"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Drawer, EmptyState, Icon } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";

export interface CollectionMember {
  memberId: string;
  memberNumber: number;
  fullName: string;
  /** Soft-deleted member whose payments remain on the ledger. */
  removed: boolean;
  amount: string;
  payments: number;
  lastPaidOn: string | null;
}

export interface CollectionSummary {
  kind: "contributions" | "fines";
  total: string;
  memberCount: number;
  members: CollectionMember[];
}

/**
 * Slide-over listing every member who has paid into a collection stream
 * (kosh contributions or fines), with what they paid and when.
 */
export function CollectionDrawer({
  open,
  onClose,
  title,
  description,
  summary,
  linkMembers = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  summary: CollectionSummary | null;
  /** Link rows to member pages (only for users allowed to view members). */
  linkMembers?: boolean;
}) {
  const [query, setQuery] = useState("");

  const members = useMemo(() => {
    if (!summary) return [];
    const q = query.trim().toLowerCase();
    if (!q) return summary.members;
    return summary.members.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        String(m.memberNumber).includes(q),
    );
  }, [summary, query]);

  function handleClose() {
    setQuery("");
    onClose();
  }

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={title}
      description={description}
    >
      {!summary ? null : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-zinc-200 px-4 py-3">
              <p className="text-xs text-zinc-500">Total collected</p>
              <p className="mt-1 text-lg font-semibold text-navy-900 tabular-nums">
                {formatMoney(summary.total)}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 px-4 py-3">
              <p className="text-xs text-zinc-500">Members who paid</p>
              <p className="mt-1 text-lg font-semibold text-navy-900 tabular-nums">
                {summary.memberCount}
              </p>
            </div>
          </div>

          {summary.members.length > 0 && (
            <label className="relative block">
              <span className="sr-only">Search members</span>
              <Icon
                name="search"
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or member number"
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none placeholder:text-zinc-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </label>
          )}

          {summary.members.length === 0 ? (
            <EmptyState
              icon="wallet"
              title="No payments yet"
              description="Members will appear here once a payment is recorded."
            />
          ) : members.length === 0 ? (
            <EmptyState
              icon="search"
              title="No matching members"
              description="Try a different name or member number."
            />
          ) : (
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {members.map((m) => (
                <li key={m.memberId}>
                  <MemberRow member={m} link={linkMembers} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Drawer>
  );
}

function MemberRow({
  member,
  link,
}: {
  member: CollectionMember;
  link: boolean;
}) {
  const body = (
    <>
      <Avatar name={member.fullName} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-navy-900">
            {member.fullName}
          </span>
          {member.removed && (
            <span className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Removed
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-zinc-500">
          #{member.memberNumber} · {member.payments}{" "}
          {member.payments === 1 ? "payment" : "payments"}
          {member.lastPaidOn && <> · last {formatDate(member.lastPaidOn)}</>}
        </span>
      </span>
      <span className="text-sm font-semibold text-navy-900 tabular-nums">
        {formatMoney(member.amount)}
      </span>
    </>
  );

  const rowClass = "flex items-center gap-3 px-4 py-3";

  // Removed members have no detail page to link to.
  if (member.removed || !link) return <div className={rowClass}>{body}</div>;

  return (
    <Link
      href={`/members/${member.memberId}`}
      className={`${rowClass} transition-colors hover:bg-zinc-50`}
    >
      {body}
    </Link>
  );
}
