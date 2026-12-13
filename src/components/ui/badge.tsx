import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger";

const tones: Record<Tone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-400" },
  brand: { pill: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  success: { pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  warning: { pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  danger: { pill: "bg-red-50 text-red-700", dot: "bg-red-500" },
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5.5 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap",
        tones[tone].pill,
        className,
      )}
    >
      {dot && (
        <span className={cn("h-1.5 w-1.5 rounded-full", tones[tone].dot)} />
      )}
      {children}
    </span>
  );
}

const statusTone: Record<string, Tone> = {
  ACTIVE: "success",
  INACTIVE: "neutral",
  PENDING: "warning",
  SUSPENDED: "danger",
  POSTED: "success",
  REVERSED: "danger",
  APPROVED: "brand",
  DISBURSED: "warning",
  REPAID: "success",
  DEFAULTED: "danger",
};

/** Maps a backend status enum to a consistently coloured pill. */
export function StatusPill({ status }: { status: string }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase();
  return (
    <Badge tone={statusTone[status] ?? "neutral"} dot>
      {label}
    </Badge>
  );
}
