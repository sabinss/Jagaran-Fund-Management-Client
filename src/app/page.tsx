import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, Logo, buttonClasses, type IconName } from "@/components/ui";
import { NavCta } from "@/components/marketing/nav-cta";
import {
  AttendanceMock,
  AuditMock,
  ChartMock,
  CommandMock,
  HeroMockup,
  LedgerMock,
  LoanMock,
  RolesMock,
} from "@/components/marketing/mockups";

const principles: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: "book", title: "Double-entry ledger", text: "Every rupee balances" },
  { icon: "clock", title: "Full audit trail", text: "Who did what, and when" },
  { icon: "shield", title: "Role-based access", text: "Officers see what they need" },
  { icon: "lock", title: "Nothing is erased", text: "Corrections stay traceable" },
];

const steps = [
  {
    title: "The admin adds members",
    text: "Import your existing register from CSV or add members one by one.",
  },
  {
    title: "Officers run meetings",
    text: "Record savings, repayments and interest as money changes hands.",
  },
  {
    title: "Everyone sees the books",
    text: "Members sign in to check their own savings, loans and history.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <Link href="/" aria-label="Kosh home">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-1 text-[13px] font-medium text-zinc-500 md:flex">
              <a href="#features" className="rounded-md px-2.5 py-1.5 hover:text-zinc-900">
                Features
              </a>
              <a href="#how-it-works" className="rounded-md px-2.5 py-1.5 hover:text-zinc-900">
                How it works
              </a>
              <a href="#trust" className="rounded-md px-2.5 py-1.5 hover:text-zinc-900">
                Security
              </a>
            </nav>
          </div>
          <NavCta />
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-[640px] [background-image:linear-gradient(to_right,rgb(228_234_243)_1px,transparent_1px),linear-gradient(to_bottom,rgb(228_234_243)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:48px_48px]"
        />
        <div
          aria-hidden
          className="absolute top-40 left-1/2 h-72 w-[720px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 text-center md:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            Built for bachat samuha
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-semibold tracking-[-0.035em] text-balance text-navy-950 md:text-6xl">
            The ledger your savings group can trust.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-pretty text-zinc-500">
            Kosh keeps meetings, savings, loans and interest in one clear,
            auditable record, so every member can see exactly where the money is.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <NavCta size="lg" />
            <a href="#features" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              See what it does
              <Icon name="arrowRight" size={16} />
            </a>
          </div>

          <div className="relative mx-auto mt-16 max-w-5xl">
            <HeroMockup />
          </div>
        </div>
      </section>

      {/* Principles strip */}
      <section id="trust" className="border-y border-zinc-200 bg-zinc-50/60">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-zinc-200 px-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x">
          {principles.map((p) => (
            <div key={p.title} className="flex items-center gap-3 py-5 lg:py-6 lg:pl-6 lg:first:pl-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600">
                <Icon name={p.icon} size={16} />
              </span>
              <div>
                <p className="text-sm font-medium text-zinc-900">{p.title}</p>
                <p className="text-xs text-zinc-500">{p.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bento features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-brand-600">Everything in one place</p>
          <h2 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-balance text-navy-950">
            From meeting table to member ledger.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-zinc-500">
            Replace the paper register and the spreadsheet with one workspace your
            officers can run in minutes, and your members can actually read.
          </p>
        </div>

        <div className="mt-14 grid gap-4 md:grid-cols-6">
          <BentoTile
            className="md:col-span-4"
            icon="book"
            title="Member ledgers"
            text="Principal, interest and corrections shown separately for every member, with balances that always reconcile."
          >
            <LedgerMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-2"
            icon="landmark"
            title="Loan tracking"
            text="Repayment progress and next installment at a glance."
          >
            <LoanMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-2"
            icon="calendar"
            title="Meetings"
            text="Attendance, dues and collections per meeting."
          >
            <AttendanceMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-2"
            icon="chart"
            title="Reports"
            text="Collections, savings and loan balances, ready to share."
          >
            <ChartMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-2"
            icon="shield"
            title="Roles & permissions"
            text="Each officer gets exactly the access their role needs."
          >
            <RolesMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-3"
            icon="clock"
            title="Audit trail"
            text="Every posting, approval and correction is recorded, never silently overwritten."
          >
            <AuditMock />
          </BentoTile>
          <BentoTile
            className="md:col-span-3"
            icon="search"
            title="Find anything with ⌘K"
            text="Jump to any member, page or action from the keyboard."
          >
            <CommandMock />
          </BentoTile>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-zinc-200">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-28">
          <div className="max-w-2xl">
            <p className="text-[13px] font-medium text-brand-600">How it works</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-navy-950">
              Up and running in an afternoon.
            </h2>
          </div>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="bg-white p-6 md:p-8">
                <span className="font-mono text-xs text-zinc-400 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-base font-semibold text-zinc-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-navy-950 px-8 py-16 text-center md:py-20">
          <div
            aria-hidden
            className="absolute inset-0 [background-image:linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] [background-size:40px_40px]"
          />
          <div
            aria-hidden
            className="absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-brand-500/30 blur-3xl"
          />
          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">
              Our group. Our own records.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-zinc-400">
              Accounts are created by your group admin. Got an invitation? Activate
              it and sign in.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/login" className={buttonClasses({ size: "lg" })}>
                Member login
              </Link>
              <Link
                href="/activate"
                className={buttonClasses({
                  variant: "ghost",
                  size: "lg",
                  className: "!text-navy-200 hover:bg-white/10 hover:!text-white",
                })}
              >
                Activate invitation
                <Icon name="arrowRight" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-[13px] text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-zinc-300">/</span>
            <span>Hamro Bachat Samuha</span>
          </div>
          <div className="flex gap-6">
            <a href="#features" className="hover:text-zinc-900">Features</a>
            <a href="#how-it-works" className="hover:text-zinc-900">How it works</a>
            <Link href="/login" className="hover:text-zinc-900">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function BentoTile({
  icon,
  title,
  text,
  className,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50/50 transition-colors hover:border-zinc-300",
        className,
      )}
    >
      <div className="p-6 pb-0">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 group-hover:text-brand-600">
          <Icon name={icon} size={15} />
        </span>
        <h3 className="mt-4 text-[15px] font-semibold text-zinc-900">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500">{text}</p>
      </div>
      <div className="mt-6 flex flex-1 items-end px-6">
        <div className="w-full translate-y-px [mask-image:linear-gradient(to_bottom,black_75%,transparent)] pb-4 transition-transform duration-300 group-hover:-translate-y-1">
          {children}
        </div>
      </div>
    </article>
  );
}
