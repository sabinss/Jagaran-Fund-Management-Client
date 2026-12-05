import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo } from "@/components/ui";

const points = [
  { icon: "book" as const, text: "Double-entry ledger, every rupee accounted for" },
  { icon: "shield" as const, text: "Role-based access for officers and members" },
  { icon: "clock" as const, text: "Full audit trail on every change" },
];

/** Split-screen frame for login / activation. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="w-fit">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">{description}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-sm text-zinc-500">{footer}</div>}
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-navy-800 bg-navy-950 text-white lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div
          aria-hidden
          className="absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] [background-size:32px_32px]"
        />
        <div className="relative max-w-md">
          <p className="text-[13px] font-medium text-brand-300">Kosh for savings groups</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
            Clear records.
            <br />
            Shared trust.
          </p>
          <ul className="mt-10 space-y-4">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-sm text-navy-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-brand-400">
                  <Icon name={p.icon} size={15} />
                </span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
