import { cn } from "@/lib/cn";
import { Badge, Icon, Kbd, StatusPill, type IconName } from "@/components/ui";

/*
 * Static product mockups for the marketing page. All data is illustrative.
 */

function Window({
  children,
  className,
  url = "app.kosh.local/dashboard",
}: {
  children: React.ReactNode;
  className?: string;
  url?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_24px_64px_-24px_rgb(24_24_27/0.18)]",
        className,
      )}
    >
      <div className="flex h-9 items-center gap-2 border-b border-zinc-200 bg-zinc-50 px-3">
        <span className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
        </span>
        <span className="mx-auto flex h-5 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[10px] text-zinc-400">
          <Icon name="lock" size={9} />
          {url}
        </span>
        <span className="w-10" />
      </div>
      {children}
    </div>
  );
}

const heroMembers = [
  { no: "014", name: "Sita Karki", phone: "98•• ••• 210", savings: "48,500.00", status: "ACTIVE" },
  { no: "015", name: "Ram Thapa", phone: "98•• ••• 774", savings: "36,200.00", status: "ACTIVE" },
  { no: "016", name: "Gita Rai", phone: "98•• ••• 019", savings: "52,750.00", status: "ACTIVE" },
  { no: "017", name: "Hari Gurung", phone: "98•• ••• 553", savings: "12,000.00", status: "INACTIVE" },
  { no: "018", name: "Maya Shrestha", phone: "98•• ••• 381", savings: "29,900.00", status: "ACTIVE" },
];

const bars = [38, 52, 44, 61, 58, 72, 66, 80, 74, 88, 83, 95];

export function HeroMockup() {
  const nav: Array<{ icon: IconName; label: string; active?: boolean }> = [
    { icon: "dashboard", label: "Overview", active: true },
    { icon: "users", label: "Members" },
    { icon: "calendar", label: "Meetings" },
    { icon: "receipt", label: "Collections" },
    { icon: "landmark", label: "Loans" },
    { icon: "chart", label: "Reports" },
  ];

  return (
    <Window>
      <div className="@container flex text-left">
        <aside className="hidden w-44 shrink-0 border-r border-zinc-200 bg-zinc-50 p-3 @xl:block">
          <div className="mb-3 flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 text-[10px] text-zinc-400">
            <Icon name="search" size={10} />
            <span className="flex-1">Search...</span>
            <span className="rounded border border-zinc-200 px-1">⌘K</span>
          </div>
          <ul className="space-y-0.5">
            {nav.map((item) => (
              <li
                key={item.label}
                className={cn(
                  "flex h-7 items-center gap-2 rounded-md px-2 text-[11px] font-medium",
                  item.active
                    ? "bg-white text-zinc-900 ring-1 ring-zinc-200"
                    : "text-zinc-500",
                )}
              >
                <Icon
                  name={item.icon}
                  size={12}
                  className={item.active ? "text-brand-600" : "text-zinc-400"}
                />
                {item.label}
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 flex-1 p-4 @xl:p-5">
          <p className="text-[13px] font-semibold text-zinc-900">Overview</p>
          <p className="text-[10px] text-zinc-500">Shrawan meeting · 21 members</p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 @2xl:grid-cols-4">
            {[
              { label: "Member deposits", value: "Rs. 8,42,600", delta: "+4.2%" },
              { label: "Loans outstanding", value: "Rs. 3,15,000", delta: "+1.8%" },
              { label: "Funds available", value: "Rs. 1,27,450", delta: "+6.1%" },
              { label: "Collection rate", value: "96.4%", delta: "+0.9%" },
            ].map((k) => (
              <div key={k.label} className="rounded-lg border border-zinc-200 p-2.5">
                <p className="text-[9.5px] font-medium text-zinc-500">{k.label}</p>
                <p className="mt-1 text-[13px] font-semibold text-zinc-900 tabular-nums">
                  {k.value}
                </p>
                <p className="text-[9px] font-medium text-emerald-600 tabular-nums">
                  {k.delta}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-2.5 grid gap-2.5 @2xl:grid-cols-5">
            <div className="overflow-hidden rounded-lg border border-zinc-200 @2xl:col-span-3">
              <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-2">
                <p className="text-[11px] font-semibold text-zinc-900">Members</p>
                <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[9px] font-medium text-white">
                  + Add
                </span>
              </div>
              <table className="w-full text-[10px]">
                <tbody className="divide-y divide-zinc-100">
                  {heroMembers.map((m) => (
                    <tr key={m.no}>
                      <td className="py-1.5 pl-3 text-zinc-400 tabular-nums">{m.no}</td>
                      <td className="py-1.5 font-medium text-zinc-800">{m.name}</td>
                      <td className="hidden py-1.5 text-zinc-500 tabular-nums @4xl:table-cell">
                        {m.phone}
                      </td>
                      <td className="py-1.5 text-right text-zinc-700 tabular-nums">
                        {m.savings}
                      </td>
                      <td className="py-1.5 pr-3 pl-2 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[9px] font-medium",
                            m.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-zinc-100 text-zinc-600",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1 w-1 rounded-full",
                              m.status === "ACTIVE" ? "bg-emerald-500" : "bg-zinc-400",
                            )}
                          />
                          {m.status === "ACTIVE" ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col rounded-lg border border-zinc-200 p-3 @2xl:col-span-2">
              <p className="text-[11px] font-semibold text-zinc-900">Savings growth</p>
              <p className="text-[9.5px] text-zinc-500">Last 12 meetings</p>
              <div className="mt-3 flex h-24 flex-1 items-end gap-1">
                {bars.map((h, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex-1 rounded-sm",
                      i === bars.length - 1 ? "bg-brand-600" : "bg-brand-100",
                    )}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Window>
  );
}

export function LedgerMock() {
  const rows = [
    { date: "2026-11-14", desc: "Monthly saving", dr: "", cr: "1,000.00", bal: "48,500.00" },
    { date: "2026-11-14", desc: "Loan repayment — principal", dr: "", cr: "2,500.00", bal: "—" },
    { date: "2026-11-14", desc: "Interest — approved rate", dr: "", cr: "375.00", bal: "—" },
    { date: "2026-10-15", desc: "Monthly saving", dr: "", cr: "1,000.00", bal: "47,500.00" },
    { date: "2026-10-02", desc: "Correction (reversal #A41)", dr: "200.00", cr: "", bal: "46,500.00" },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-zinc-50 text-[9px] font-medium text-zinc-600">
            SK
          </span>
          <span className="text-xs font-medium text-zinc-900">Sita Karki · #014</span>
        </div>
        <Badge tone="success" dot>
          Balanced
        </Badge>
      </div>
      <table className="w-full text-[11px]">
        <thead className="border-b border-zinc-200 bg-zinc-50/60 text-zinc-500">
          <tr>
            <th className="px-3.5 py-1.5 text-left font-medium">Date</th>
            <th className="py-1.5 text-left font-medium">Description</th>
            <th className="py-1.5 text-right font-medium">Debit</th>
            <th className="px-3.5 py-1.5 text-right font-medium">Credit</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="px-3.5 py-1.5 text-zinc-500 tabular-nums">{r.date}</td>
              <td className="py-1.5 text-zinc-800">{r.desc}</td>
              <td className="py-1.5 text-right text-red-600 tabular-nums">{r.dr}</td>
              <td className="px-3.5 py-1.5 text-right text-zinc-900 tabular-nums">{r.cr}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LoanMock() {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-900">Loan #L-0213</span>
        <StatusPill status="ACTIVE" />
      </div>
      <p className="mt-3 text-[10px] font-medium text-zinc-500">Principal repaid</p>
      <p className="text-lg font-semibold text-zinc-900 tabular-nums">
        Rs. 31,000 <span className="text-xs font-normal text-zinc-400">/ 50,000</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full w-[62%] rounded-full bg-brand-600" />
      </div>
      <div className="mt-3 flex justify-between text-[10px] text-zinc-500 tabular-nums">
        <span>Next due · Mangsir 15</span>
        <span className="font-medium text-zinc-700">Rs. 2,500</span>
      </div>
    </div>
  );
}

export function AttendanceMock() {
  const present = [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1];
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3.5">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-zinc-900">Shrawan meeting</span>
        <span className="text-[10px] text-zinc-500 tabular-nums">18 / 21 present</span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {present.map((p, i) => (
          <span
            key={i}
            className={cn(
              "flex aspect-square items-center justify-center rounded-md border text-[9px] font-medium tabular-nums",
              p
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-dashed border-zinc-200 text-zinc-300",
            )}
          >
            {String(i + 1).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ChartMock() {
  const data = [
    { label: "Savings", value: 84, tone: "bg-brand-600" },
    { label: "Loans", value: 52, tone: "bg-brand-300" },
    { label: "Interest", value: 28, tone: "bg-zinc-300" },
    { label: "Fines", value: 9, tone: "bg-zinc-200" },
  ];
  return (
    <div className="space-y-2.5 rounded-lg border border-zinc-200 bg-white p-3.5">
      {data.map((d) => (
        <div key={d.label}>
          <div className="flex justify-between text-[10px]">
            <span className="text-zinc-600">{d.label}</span>
            <span className="font-medium text-zinc-900 tabular-nums">{d.value}%</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-zinc-100">
            <div className={cn("h-full rounded-full", d.tone)} style={{ width: `${d.value}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RolesMock() {
  const roles = [
    { role: "President", perms: "Approve loans", on: true },
    { role: "Treasurer", perms: "Record collections", on: true },
    { role: "Committee", perms: "Create meetings", on: true },
    { role: "Member", perms: "Approve loans", on: false },
  ];
  return (
    <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
      {roles.map((r) => (
        <div key={r.role} className="flex items-center justify-between px-3.5 py-2">
          <div>
            <p className="text-[11px] font-medium text-zinc-900">{r.role}</p>
            <p className="text-[10px] text-zinc-500">{r.perms}</p>
          </div>
          <span
            className={cn(
              "flex h-4 w-7 items-center rounded-full p-0.5 transition-colors",
              r.on ? "justify-end bg-brand-600" : "justify-start bg-zinc-200",
            )}
          >
            <span className="h-3 w-3 rounded-full bg-white" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function AuditMock() {
  const events = [
    { who: "Treasurer", what: "posted deposit", ref: "Rs. 1,000 · #014", time: "2m" },
    { who: "President", what: "approved loan", ref: "L-0213", time: "1h" },
    { who: "Admin", what: "deactivated member", ref: "#017", time: "3h" },
    { who: "Treasurer", what: "reversed entry", ref: "#A41", time: "1d" },
  ];
  return (
    <ol className="relative space-y-3 rounded-lg border border-zinc-200 bg-white p-3.5">
      <span className="absolute top-5 bottom-5 left-[21px] w-px bg-zinc-200" aria-hidden />
      {events.map((e, i) => (
        <li key={i} className="relative flex items-center gap-3 text-[11px]">
          <span
            className={cn(
              "relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border-2 border-white ring-1",
              i === 0 ? "bg-brand-600 ring-brand-200" : "bg-zinc-300 ring-zinc-200",
            )}
          />
          <span className="min-w-0 flex-1 truncate text-zinc-600">
            <span className="font-medium text-zinc-900">{e.who}</span> {e.what}{" "}
            <span className="text-zinc-500 tabular-nums">{e.ref}</span>
          </span>
          <span className="text-[10px] text-zinc-400 tabular-nums">{e.time}</span>
        </li>
      ))}
    </ol>
  );
}

export function CommandMock() {
  const items: Array<{ icon: IconName; label: string; hint?: string; active?: boolean }> = [
    { icon: "user", label: "Sita Karki", hint: "#014", active: true },
    { icon: "user", label: "Sita Rai", hint: "#031" },
    { icon: "userPlus", label: "Add member" },
    { icon: "upload", label: "Import members from CSV" },
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <div className="flex h-10 items-center gap-2 border-b border-zinc-200 px-3 text-xs">
        <Icon name="search" size={13} className="text-zinc-400" />
        <span className="text-zinc-900">sita</span>
        <span className="h-3.5 w-px animate-pulse bg-brand-600" />
        <span className="ml-auto">
          <Kbd>Esc</Kbd>
        </span>
      </div>
      <div className="p-1">
        {items.map((item) => (
          <div
            key={item.label}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[11px]",
              item.active ? "bg-zinc-100 text-zinc-900" : "text-zinc-600",
            )}
          >
            <Icon name={item.icon} size={12} className="text-zinc-400" />
            <span className="flex-1">{item.label}</span>
            {item.hint && <span className="text-[10px] text-zinc-400 tabular-nums">{item.hint}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
