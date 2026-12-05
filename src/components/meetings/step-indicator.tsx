"use client";

import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui";

interface Step {
  label: string;
  icon: IconName;
}

const STEPS: Step[] = [
  { label: "Agenda", icon: "file" },
  { label: "Attendance", icon: "users" },
  { label: "Collection", icon: "receipt" },
  { label: "Review", icon: "search" },
  { label: "Approval", icon: "shield" },
];

export function StepIndicator({ current }: { current: number }) {
  return (
    <nav className="flex items-center gap-1 overflow-x-auto pb-2">
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={step.label} className="flex items-center gap-1">
            {i > 0 && (
              <div
                className={cn(
                  "h-px w-6 flex-shrink-0",
                  done ? "bg-brand-500" : "bg-zinc-200",
                )}
              />
            )}
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap",
                done && "bg-brand-50 text-brand-700",
                active && "bg-navy-900 text-white",
                !done && !active && "bg-zinc-100 text-zinc-400",
              )}
            >
              <Icon name={done ? "check" : step.icon} size={14} />
              {step.label}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
