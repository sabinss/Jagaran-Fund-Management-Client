import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

/**
 * Composable data-table primitives. Wrap in <TableCard> for the bordered
 * container; put filters in <TableToolbar>.
 */
export function TableCard({
  toolbar,
  footer,
  children,
}: {
  toolbar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {toolbar && (
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {toolbar}
        </div>
      )}
      <div className="overflow-x-auto">{children}</div>
      {footer && <div className="border-t border-zinc-200 px-4 py-3">{footer}</div>}
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return <table className="min-w-full text-sm">{children}</table>;
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-zinc-200 bg-zinc-50/60">
      <tr>{children}</tr>
    </thead>
  );
}

export function TH({
  className,
  align = "left",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: "left" | "right" }) {
  return (
    <th
      className={cn(
        "h-10 px-4 text-xs font-medium whitespace-nowrap text-zinc-500",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
      {...props}
    />
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-zinc-100">{children}</tbody>;
}

export function TR({
  id,
  className,
  onClick,
  children,
}: {
  id?: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <tr
      id={id}
      onClick={onClick}
      className={cn(
        "group transition-colors hover:bg-zinc-50/80",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </tr>
  );
}

export function TD({
  className,
  align = "left",
  numeric = false,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & {
  align?: "left" | "right";
  numeric?: boolean;
}) {
  return (
    <td
      className={cn(
        "h-12 px-4 whitespace-nowrap text-zinc-700",
        align === "right" ? "text-right" : "text-left",
        numeric && "tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

export function TableSkeleton({
  columns,
  rows = 6,
}: {
  columns: number;
  rows?: number;
}) {
  return (
    <tbody className="divide-y divide-zinc-100">
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r}>
          {Array.from({ length: columns }, (_, c) => (
            <td key={c} className="h-12 px-4">
              <div
                className="h-3.5 animate-pulse rounded bg-zinc-100"
                style={{ width: c === 0 ? "40%" : `${50 + ((r + c) % 4) * 10}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between text-[13px] text-zinc-500">
      <span className="tabular-nums">
        Page {page} of {Math.max(totalPages, 1)} · {total} total
      </span>
      <div className="flex gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          icon="chevronLeft"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
