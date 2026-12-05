import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icon";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border border-zinc-200 bg-white", className)}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[13px] text-zinc-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

/** Definition list for read-only record details. */
export function DetailList({
  items,
}: {
  items: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <dl className="divide-y divide-zinc-100">
      {items.map((item) => (
        <div
          key={item.label}
          className="grid grid-cols-3 gap-4 px-5 py-3 text-sm"
        >
          <dt className="text-zinc-500">{item.label}</dt>
          <dd className="col-span-2 text-navy-900">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  trend,
  loading = false,
  onClick,
  actionLabel,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: IconName;
  trend?: { value: string; positive?: boolean };
  loading?: boolean;
  /** Makes the whole card a button, e.g. to open a drill-down drawer. */
  onClick?: () => void;
  /** Call-to-action shown on clickable cards. */
  actionLabel?: string;
}) {
  const content = (
    <>
      <span className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-zinc-500">{label}</span>
        {icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 text-zinc-500">
            <Icon name={icon} size={14} />
          </span>
        )}
      </span>
      <span className="mt-3 flex items-baseline gap-2">
        {loading ? (
          <span className="block h-8 w-24 animate-pulse rounded-md bg-zinc-100" />
        ) : (
          <span className="text-2xl font-semibold tracking-tight text-navy-900 tabular-nums">
            {value}
          </span>
        )}
        {trend && !loading && (
          <span
            className={cn(
              "text-xs font-medium tabular-nums",
              trend.positive === false ? "text-red-600" : "text-emerald-600",
            )}
          >
            {trend.value}
          </span>
        )}
      </span>
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
      {onClick && actionLabel && (
        <span className="mt-3 flex items-center gap-1 text-xs font-medium text-brand-700">
          {actionLabel}
          <Icon
            name="chevronRight"
            size={12}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      )}
    </>
  );

  const base = "block w-full rounded-xl border border-zinc-200 bg-white p-5 text-left";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          base,
          "group cursor-pointer transition-colors hover:border-brand-300 hover:bg-brand-50/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        )}
      >
        {content}
      </button>
    );
  }

  return <div className={base}>{content}</div>;
}
