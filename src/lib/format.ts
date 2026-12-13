export function formatRole(role: string): string {
  return role
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatDate(
  value: string | Date,
  style: "short" | "long" = "short",
): string {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: style === "long" ? "long" : "short",
    day: "numeric",
  });
}

const npr = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return `Rs. ${npr.format(Number.isFinite(n) ? n : 0)}`;
}

const nprCompact = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Like formatMoney, but drops ".00" for whole amounts: "Rs. 1,820". */
export function formatMoneyCompact(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return `Rs. ${nprCompact.format(Number.isFinite(n) ? n : 0)}`;
}

/** "2026-12-08" -> "8 Dec 2026". Parses the parts directly so the timezone cannot shift the day. */
export function formatDayMonthYear(value: string): string {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
