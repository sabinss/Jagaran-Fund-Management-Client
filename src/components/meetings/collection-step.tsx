"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import {
  PAYMENT_METHOD_LABEL,
  type Meeting,
  type Attendance,
  type Collection,
  type ActiveLoan,
  type PaymentMethod,
} from "@/lib/meetings";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Icon,
  Input,
  SegmentedControl,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  useToast,
} from "@/components/ui";

interface CollectionDefaults {
  defaultDepositAmount: string;
  defaultKoshAmount: string;
  defaultInterestRate: string;
}

interface Draft {
  memberId: string;
  paymentMethod: PaymentMethod;
  deposit: string;
  kosh: string;
  fine: string;
  interest: string;
  principal: string;
  remarks: string;
}

function draftTotal(d: Draft) {
  return (
    (parseFloat(d.deposit) || 0) +
    (parseFloat(d.kosh) || 0) +
    (parseFloat(d.fine) || 0) +
    (parseFloat(d.interest) || 0) +
    (parseFloat(d.principal) || 0)
  );
}

function MemberRow({
  att,
  draft,
  loan,
  expanded,
  onToggle,
  onUpdate,
  onMethodChange,
}: {
  att: Attendance;
  draft: Draft;
  loan: ActiveLoan | undefined;
  expanded: boolean;
  onToggle: () => void;
  onUpdate: (field: Exclude<keyof Draft, "paymentMethod" | "memberId">, value: string) => void;
  onMethodChange: (method: PaymentMethod) => void;
}) {
  const total = draftTotal(draft);
  const isExpiring =
    loan?.monthsRemaining !== null &&
    loan?.monthsRemaining !== undefined &&
    loan.monthsRemaining <= 3;

  return (
    <div className={`border-b border-zinc-100 last:border-b-0 ${loan ? "bg-amber-50/30" : ""}`}>
      {/* Summary row — always visible */}
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50/80"
      >
        <span className="w-8 text-center text-xs font-medium text-zinc-400 tabular-nums">
          {att.memberNumber}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-navy-900">
              {att.fullName}
            </span>
            {loan && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                Loan
              </span>
            )}
            {isExpiring && (
              <Icon
                name="alertTriangle"
                size={13}
                className="animate-pulse text-red-500"
              />
            )}
          </span>
          <BreakdownLine draft={draft} hasLoan={!!loan} />
        </span>

        <Badge tone={draft.paymentMethod === "ONLINE" ? "brand" : "neutral"}>
          {PAYMENT_METHOD_LABEL[draft.paymentMethod]}
        </Badge>

        <span className="text-right">
          <span className="block text-sm font-semibold text-navy-900 tabular-nums">
            {formatMoney(total)}
          </span>
          <span className="block text-[10px] text-zinc-400">total</span>
        </span>

        <Icon
          name={expanded ? "chevronUp" : "chevronDown"}
          size={16}
          className="text-zinc-400"
        />
      </button>

      {/* Expanded detail — slide down */}
      {expanded && (
        <div className="border-t border-zinc-100 bg-white px-4 pb-4 pt-3">
          {loan && <LoanInfoBar loan={loan} />}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-zinc-500">
              Payment method
            </span>
            <SegmentedControl<PaymentMethod>
              value={draft.paymentMethod}
              onChange={onMethodChange}
              options={[
                { value: "CASH", label: "Cash" },
                { value: "ONLINE", label: "Online" },
              ]}
            />
            <span className="text-[11px] text-zinc-400">
              {draft.paymentMethod === "ONLINE"
                ? "Recorded in the bank account"
                : "Recorded in cash in hand"}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">
                Deposit <span className="text-red-400">*</span>
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={draft.deposit}
                onChange={(e) => onUpdate("deposit", e.target.value)}
                className="text-right tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">
                Kosh <span className="text-red-400">*</span>
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={draft.kosh}
                onChange={(e) => onUpdate("kosh", e.target.value)}
                className="text-right tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">
                Fine
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                value={draft.fine}
                onChange={(e) => onUpdate("fine", e.target.value)}
                className="text-right tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">
                Interest {loan && <span className="text-red-400">*</span>}
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                disabled={!loan}
                value={draft.interest}
                onChange={(e) => onUpdate("interest", e.target.value)}
                className={`text-right tabular-nums ${loan ? "ring-1 ring-amber-300" : ""} ${!loan ? "opacity-40" : ""}`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">
                Principal
              </label>
              <Input
                type="number"
                min="0"
                step="any"
                disabled={!loan}
                value={draft.principal}
                onChange={(e) => onUpdate("principal", e.target.value)}
                className={`text-right tabular-nums ${!loan ? "opacity-40" : ""}`}
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Remarks
            </label>
            <Input
              type="text"
              maxLength={500}
              placeholder="Add a note"
              value={draft.remarks}
              onChange={(e) => onUpdate("remarks", e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function BreakdownLine({ draft, hasLoan }: { draft: Draft; hasLoan: boolean }) {
  const parts: string[] = [];
  const deposit = parseFloat(draft.deposit) || 0;
  const kosh = parseFloat(draft.kosh) || 0;
  const fine = parseFloat(draft.fine) || 0;
  const interest = parseFloat(draft.interest) || 0;
  const principal = parseFloat(draft.principal) || 0;

  if (deposit) parts.push(`${formatMoney(deposit)} deposit`);
  if (kosh) parts.push(`${formatMoney(kosh)} kosh`);
  if (fine) parts.push(`${formatMoney(fine)} fine`);
  if (interest) parts.push(`${formatMoney(interest)} interest`);
  if (principal) parts.push(`${formatMoney(principal)} principal`);

  if (parts.length === 0) return null;

  return (
    <span
      className={`mt-0.5 block text-[11px] ${hasLoan ? "text-amber-600" : "text-zinc-400"}`}
    >
      {parts.join(" + ")}
    </span>
  );
}

function LoanInfoBar({ loan }: { loan: ActiveLoan }) {
  const isExpiring =
    loan.monthsRemaining !== null && loan.monthsRemaining <= 3;

  return (
    <div
      className={`rounded-lg border px-3 py-2.5 text-xs ${
        isExpiring
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>
          <span className="text-[10px] uppercase tracking-wide opacity-70">
            Principal
          </span>{" "}
          <span className="font-semibold">{formatMoney(loan.principalAmount)}</span>
        </span>
        <span>
          <span className="text-[10px] uppercase tracking-wide opacity-70">
            Remaining
          </span>{" "}
          <span className="font-semibold">{formatMoney(loan.remainingPrincipal)}</span>
        </span>
        <span>
          <span className="text-[10px] uppercase tracking-wide opacity-70">
            Rate
          </span>{" "}
          <span className="font-semibold">{loan.interestRate}%</span>
        </span>
        {loan.disbursementDate && (
          <span>
            <span className="text-[10px] uppercase tracking-wide opacity-70">
              Taken
            </span>{" "}
            <span className="font-semibold">
              {formatDate(loan.disbursementDate)}
            </span>
          </span>
        )}
        {loan.expiryDate && (
          <span>
            <span className="text-[10px] uppercase tracking-wide opacity-70">
              Expires
            </span>{" "}
            <span className={`font-semibold ${isExpiring ? "text-red-700" : ""}`}>
              {formatDate(loan.expiryDate)}
            </span>
          </span>
        )}
        {isExpiring && (
          <span className="ml-auto font-semibold">
            {loan.monthsRemaining === 0
              ? "Loan has expired"
              : `${loan.monthsRemaining} month${loan.monthsRemaining === 1 ? "" : "s"} left`}
          </span>
        )}
      </div>
    </div>
  );
}

export function CollectionStep({
  meeting,
  onUpdated,
}: {
  meeting: Meeting;
  onUpdated: () => void;
}) {
  const toast = useToast();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [activeLoans, setActiveLoans] = useState<ActiveLoan[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loanByMember = new Map(activeLoans.map((l) => [l.memberId, l]));

  const fetchData = useCallback(async () => {
    try {
      const [att, col, loans, defaults] = await Promise.all([
        api.get<Attendance[]>(`/meetings/${meeting.id}/attendance`),
        api.get<Collection[]>(`/meetings/${meeting.id}/collections`),
        api.get<ActiveLoan[]>(`/meetings/${meeting.id}/active-loans`),
        api.get<CollectionDefaults>("/settings/group"),
      ]);
      setAttendances(att);
      setCollections(col);
      setActiveLoans(loans);

      const hasExisting = col.length > 0;
      const present = att.filter((a) => a.present);
      const loanMap = new Map(loans.map((l) => [l.memberId, l]));

      setDrafts(
        present.map((a) => {
          const existing = col.find((c) => c.memberId === a.memberId);
          if (existing) {
            return {
              memberId: a.memberId,
              paymentMethod: existing.paymentMethod,
              deposit: existing.depositAmount,
              kosh: existing.koshAmount,
              fine: existing.fineAmount,
              interest: existing.interestAmount,
              principal: existing.principalAmount,
              remarks: existing.remarks ?? "",
            };
          }
          const loan = loanMap.get(a.memberId);
          const loanRate = loan ? parseFloat(loan.interestRate) : 0;
          const autoInterest = loan
            ? (parseFloat(loan.remainingPrincipal) * loanRate / 100 / 12).toFixed(2)
            : "0";

          return {
            memberId: a.memberId,
            paymentMethod: "CASH" as PaymentMethod,
            deposit: hasExisting ? "0" : defaults.defaultDepositAmount,
            kosh: hasExisting ? "0" : defaults.defaultKoshAmount,
            fine: "0",
            interest: hasExisting ? "0" : autoInterest,
            principal: "0",
            remarks: "",
          };
        }),
      );
    } catch {
      toast("Failed to load collection data");
    } finally {
      setLoading(false);
    }
  }, [meeting.id, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateDraft = (
    memberId: string,
    field: Exclude<keyof Draft, "paymentMethod" | "memberId">,
    value: string,
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.memberId === memberId ? { ...d, [field]: value } : d)),
    );
  };

  const updateMethod = (memberId: string, paymentMethod: PaymentMethod) => {
    setDrafts((prev) =>
      prev.map((d) => (d.memberId === memberId ? { ...d, paymentMethod } : d)),
    );
  };

  const setAllMethods = (paymentMethod: PaymentMethod) => {
    setDrafts((prev) => prev.map((d) => ({ ...d, paymentMethod })));
  };

  const presentMembers = attendances.filter((a) => a.present);

  const grandTotal = drafts.reduce((sum, d) => sum + draftTotal(d), 0);

  const validate = (): string[] => {
    const errs: string[] = [];
    for (const d of drafts) {
      const att = presentMembers.find((a) => a.memberId === d.memberId);
      const name = att?.fullName ?? d.memberId;
      if (!parseFloat(d.deposit) || parseFloat(d.deposit) <= 0) {
        errs.push(`${name}: Deposit is required`);
      }
      if (!parseFloat(d.kosh) || parseFloat(d.kosh) <= 0) {
        errs.push(`${name}: Kosh is required`);
      }
      const loan = loanByMember.get(d.memberId);
      if (loan && (!parseFloat(d.interest) || parseFloat(d.interest) <= 0)) {
        errs.push(`${name}: Interest is required (has active loan)`);
      }
    }
    return errs;
  };

  const buildEntries = () =>
    drafts.map((d) => {
      const loan = loanByMember.get(d.memberId);
      return {
        memberId: d.memberId,
        paymentMethod: d.paymentMethod,
        deposit: parseFloat(d.deposit) || 0,
        kosh: parseFloat(d.kosh) || 0,
        fine: parseFloat(d.fine) || 0,
        interest: parseFloat(d.interest) || 0,
        principal: parseFloat(d.principal) || 0,
        loanId: loan?.loanId,
        remarks: d.remarks.trim(),
      };
    });

  const handleSave = async () => {
    setErrors([]);
    setSaving(true);
    try {
      const entries = buildEntries();
      await api.put(`/meetings/${meeting.id}/collections`, { entries });
      toast("Collections saved");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to save collections");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors([]);
    setSubmitting(true);
    try {
      const entries = buildEntries();
      await api.put(`/meetings/${meeting.id}/collections`, { entries });
      await api.post(`/meetings/${meeting.id}/submit-review`);
      toast("Submitted for review");
      onUpdated();
    } catch (err: any) {
      toast(err.code ?? "Failed to submit for review");
    } finally {
      setSubmitting(false);
    }
  };

  const absentFines = collections.filter((c) => {
    const att = attendances.find((a) => a.memberId === c.memberId);
    return att && !att.present && parseFloat(c.fineAmount) > 0;
  });

  if (loading) {
    return (
      <Card>
        <CardHeader title="Collection" />
        <div className="p-8 text-center text-sm text-zinc-400">Loading...</div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {meeting.status === "PENDING" && (
        <Alert tone="warning">
          This meeting was deferred. Update the collection data and re-submit.
        </Alert>
      )}

      {errors.length > 0 && (
        <Alert tone="danger">
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Card>
        <CardHeader
          title="Collection — Present Members"
          description={`${presentMembers.length} member${presentMembers.length === 1 ? "" : "s"} · Grand total: ${formatMoney(grandTotal)}`}
          actions={
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">Set all</span>
              <SegmentedControl<PaymentMethod>
                value={
                  drafts.length > 0 &&
                  drafts.every((d) => d.paymentMethod === "ONLINE")
                    ? "ONLINE"
                    : "CASH"
                }
                onChange={setAllMethods}
                options={[
                  { value: "CASH", label: "Cash" },
                  { value: "ONLINE", label: "Online" },
                ]}
              />
            </div>
          }
        />

        <div className="divide-y divide-zinc-100">
          {drafts.map((d) => {
            const att = presentMembers.find((a) => a.memberId === d.memberId);
            if (!att) return null;
            return (
              <MemberRow
                key={d.memberId}
                att={att}
                draft={d}
                loan={loanByMember.get(d.memberId)}
                expanded={expandedId === d.memberId}
                onToggle={() =>
                  setExpandedId((prev) =>
                    prev === d.memberId ? null : d.memberId,
                  )
                }
                onUpdate={(field, value) =>
                  updateDraft(d.memberId, field, value)
                }
                onMethodChange={(method) => updateMethod(d.memberId, method)}
              />
            );
          })}
        </div>
      </Card>

      {absentFines.length > 0 && (
        <Card>
          <CardHeader
            title="Auto-Fines — Absent Members"
            description="These fines are automatically applied for absent members"
          />
          <Table>
            <THead>
              <TH className="w-16">No.</TH>
              <TH>Member</TH>
              <TH className="w-32">Fine</TH>
              <TH>Reason</TH>
            </THead>
            <TBody>
              {absentFines.map((c) => (
                <TR key={c.id}>
                  <TD numeric className="text-zinc-500">
                    {c.memberNumber}
                  </TD>
                  <TD className="font-medium text-navy-900">{c.fullName}</TD>
                  <TD numeric>{formatMoney(c.fineAmount)}</TD>
                  <TD className="text-zinc-500">{c.fineReason ?? "—"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={handleSave} loading={saving}>
          Save Draft
        </Button>
        <Button onClick={handleSubmit} loading={submitting}>
          Submit for Review
        </Button>
      </div>
    </div>
  );
}
