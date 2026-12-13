import { formatDayMonthYear, formatMoneyCompact } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, type Collection } from "@/lib/meetings";
import { Badge } from "@/components/ui";

/** Payment lines in the order a member thinks about them. Zero lines are hidden. */
function paymentLines(c: Collection) {
  return [
    { label: "Monthly savings", amount: Number(c.depositAmount) },
    { label: "Kosh contribution", amount: Number(c.koshAmount) },
    { label: "Loan principal", amount: Number(c.principalAmount) },
    { label: "Loan interest", amount: Number(c.interestAmount) },
    { label: "Fine", amount: Number(c.fineAmount) },
  ].filter((line) => line.amount > 0);
}

export function paymentTotal(c: Collection): number {
  return (
    Number(c.depositAmount) +
    Number(c.koshAmount) +
    Number(c.principalAmount) +
    Number(c.interestAmount) +
    Number(c.fineAmount)
  );
}

/** One member's payment, laid out like a receipt. */
export function PaymentSummaryCard({
  collection,
  meetingDate,
}: {
  collection: Collection;
  meetingDate: string;
}) {
  const lines = paymentLines(collection);
  const online = collection.paymentMethod === "ONLINE";

  return (
    <div className="flex flex-col rounded-xl border border-zinc-200 bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400">
            Member
          </p>
          <p className="truncate text-sm font-semibold text-navy-900">
            {collection.fullName}
          </p>
        </div>
        <Badge tone={online ? "brand" : "neutral"} dot>
          {PAYMENT_METHOD_LABEL[collection.paymentMethod]}
        </Badge>
      </div>

      <div className="flex-1 px-4 py-3">
        <p className="mb-2 text-xs font-medium text-zinc-500">Payment received</p>
        {lines.length === 0 ? (
          <p className="py-2 text-sm text-zinc-400">No payment entered</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-400">
                <th className="pb-1 font-medium">Payment type</th>
                <th className="pb-1 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.label} className="border-t border-zinc-50">
                  <td className="py-1.5 text-zinc-600">{line.label}</td>
                  <td className="py-1.5 text-right tabular-nums text-navy-900">
                    {formatMoneyCompact(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/70 px-4 py-2.5">
        <span className="text-sm font-medium text-zinc-600">Total received</span>
        <span className="text-base font-semibold tabular-nums text-navy-900">
          {formatMoneyCompact(paymentTotal(collection))}
        </span>
      </div>

      <p className="px-4 py-2 text-xs text-zinc-500">
        Payment method: {PAYMENT_METHOD_LABEL[collection.paymentMethod]} · Meeting date:{" "}
        {formatDayMonthYear(meetingDate)}
      </p>
    </div>
  );
}
