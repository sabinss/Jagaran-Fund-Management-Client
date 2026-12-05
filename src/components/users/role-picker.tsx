"use client";

import { cn } from "@/lib/cn";
import { formatRole } from "@/lib/format";
import { Icon } from "@/components/ui";

export interface RoleOption {
  name: string;
  description: string | null;
}

/** Multi-select list of roles rendered as checkable rows. */
export function RolePicker({
  roles,
  selected,
  onChange,
}: {
  roles: RoleOption[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  function toggle(name: string) {
    onChange(
      selected.includes(name)
        ? selected.filter((r) => r !== name)
        : [...selected, name],
    );
  }

  return (
    <div className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200">
      {roles.map((role) => {
        const checked = selected.includes(role.name);
        const label = formatRole(role.name);
        const description =
          role.description &&
          role.description.toLowerCase() !== label.toLowerCase()
            ? role.description
            : null;
        return (
          <button
            key={role.name}
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => toggle(role.name)}
            className={cn(
              "flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors",
              checked ? "bg-brand-50/50" : "hover:bg-zinc-50",
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                checked
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-zinc-300 bg-white",
              )}
            >
              {checked && <Icon name="check" size={11} strokeWidth={3} />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-zinc-900">
                {label}
              </span>
              {description && (
                <span className="block text-xs text-zinc-500">
                  {description}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
