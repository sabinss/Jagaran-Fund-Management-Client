"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { PERMISSIONS } from "@/lib/permissions";
import {
  BATCH_LIMIT,
  DEFAULT_STANDARDS,
  checkCash,
  chunk,
  clearSaved,
  countTransactions,
  readSaved,
  sanitizeDrafts,
  sumDrafts,
  todayLocal,
  toBatchEntries,
  validateDraft,
  writeSaved,
  type BatchError,
  type BatchResponse,
  type Drafts,
  type Sheet,
  type Standards,
} from "@/lib/collections";
import { Button, EmptyState, PageHeader, PageLoader, useToast } from "@/components/ui";
import { CollectionReview } from "./collection-review";
import { CollectionResult, type PostSummary } from "./collection-result";
import { CollectionSheet } from "./collection-sheet";

type Stage = "enter" | "review" | "done";

const STEPS: Array<{ stage: Stage; label: string }> = [
  { stage: "enter", label: "Enter" },
  { stage: "review", label: "Review" },
  { stage: "done", label: "Posted" },
];

export function MonthlyCollection() {
  const { hasPermission } = useAuth();
  const canRecord = hasPermission(PERMISSIONS.COLLECTIONS_RECORD);

  // Lazy initialisers: this only renders after sign-in, never during prerender.
  const [period, setPeriod] = useState(() => todayLocal().slice(0, 7));
  const [date, setDate] = useState(todayLocal);
  const [reloadKey, setReloadKey] = useState(0);

  if (!canRecord) {
    return (
      <>
        <PageHeader title="Monthly collection" />
        <EmptyState
          icon="lock"
          title="You can't record collections"
          description="Recording a monthly collection needs the collections:record permission. Ask an administrator if you need it."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Monthly collection"
        description="Enter what each member paid at the meeting, review the draft, then post it to the ledger."
      />
      {/* Remounting on month change (or after posting) reloads the sheet from scratch. */}
      <Workspace
        key={`${period}:${reloadKey}`}
        period={period}
        date={date}
        onPeriodChange={(next) => {
          setPeriod(next);
          setDate((current) => (current.startsWith(next) ? current : `${next}-01`));
        }}
        onDateChange={setDate}
        onReload={() => setReloadKey((k) => k + 1)}
      />
    </>
  );
}

function Workspace({
  period,
  date,
  onPeriodChange,
  onDateChange,
  onReload,
}: {
  period: string;
  date: string;
  onPeriodChange: (period: string) => void;
  onDateChange: (date: string) => void;
  onReload: () => void;
}) {
  const toast = useToast();

  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [loadError, setLoadError] = useState("");
  const [drafts, setDrafts] = useState<Drafts>({});
  const [standards, setStandards] = useState<Standards>(DEFAULT_STANDARDS);
  const [stage, setStage] = useState<Stage>("enter");
  const [cashCounted, setCashCounted] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<PostSummary | null>(null);

  const load = useCallback(() => {
    api
      .get<Sheet>(`/accounting/collections/monthly/sheet?period=${period}`)
      .then((loaded) => {
        const saved = readSaved(period);
        setSheet(loaded);
        setDrafts(sanitizeDrafts(loaded, saved.drafts));
        if (saved.standards) setStandards(saved.standards);
        setLoadError("");
      })
      .catch((err) =>
        setLoadError(err instanceof Error ? err.message : "Couldn't load the collection sheet."),
      );
  }, [period]);

  useEffect(load, [load]);

  // Keep the draft across reloads and accidental tab closes (until it is posted).
  useEffect(() => {
    if (sheet && stage !== "done") writeSaved(period, drafts, standards);
  }, [sheet, stage, period, drafts, standards]);

  const ctx = useMemo(
    () => ({ period, transactionDate: date, standards }),
    [period, date, standards],
  );
  const issues = useMemo(
    () => (sheet ? validateDraft(sheet, drafts, ctx) : []),
    [sheet, drafts, ctx],
  );
  const totals = useMemo(
    () => (sheet ? sumDrafts(sheet, drafts) : null),
    [sheet, drafts],
  );
  const entries = useMemo(
    () => (sheet ? toBatchEntries(sheet, drafts, standards) : []),
    [sheet, drafts, standards],
  );

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goReview() {
    setAcknowledged(false);
    setStage("review");
    scrollTop();
  }

  function editMember(memberId: string) {
    setStage("enter");
    setTimeout(() => {
      document
        .getElementById(`row-${memberId}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 60);
  }

  async function submit() {
    if (!sheet || !totals) return;
    // Re-check at the moment of posting, not just when the button was enabled.
    const cashIssue = checkCash(cashCounted, totals.total);
    if (cashIssue || issues.some((i) => i.severity === "error") || entries.length === 0) return;

    setSubmitting(true);
    const names = new Map(sheet.members.map((m) => [m.id, m.fullName]));
    const batches = chunk(entries, BATCH_LIMIT);
    const posted: BatchResponse["members"] = [];
    const errors: BatchError[] = [];

    for (let i = 0; i < batches.length; i++) {
      try {
        const res = await api.post<BatchResponse>("/accounting/collections/monthly", {
          period,
          transactionDate: date,
          entries: batches[i],
        });
        posted.push(...res.members);
        errors.push(...res.errors);
      } catch (err) {
        // The request itself failed: nothing in this batch or the ones after it went through.
        const message = err instanceof Error ? err.message : "Request failed";
        for (const batch of batches.slice(i)) {
          for (const entry of batch) {
            errors.push({ memberId: entry.memberId, type: "request", message: `Not posted: ${message}` });
          }
        }
        break;
      }
    }

    const failedIds = new Set(errors.map((e) => e.memberId));
    const kept: Drafts = {};
    for (const id of failedIds) if (drafts[id]) kept[id] = drafts[id];
    if (failedIds.size === 0) clearSaved(period);
    else writeSaved(period, kept, standards);

    const withTransactions = posted.filter((m) => m.transactions.length > 0);
    setSummary({
      membersPosted: withTransactions.length,
      transactionsPosted: withTransactions.reduce((n, m) => n + m.transactions.length, 0),
      errors: errors.map((e) => ({ ...e, message: friendly(e.message, names.get(e.memberId)) })),
    });
    setSubmitting(false);
    setStage("done");
    scrollTop();
    if (errors.length === 0) toast("Collection posted");
  }

  if (loadError) {
    return (
      <EmptyState
        icon="alert"
        title="Couldn't load the collection sheet"
        description={loadError}
        action={
          <Button variant="secondary" onClick={onReload}>
            Try again
          </Button>
        }
      />
    );
  }

  if (!sheet || !totals) return <PageLoader />;

  return (
    <div className="space-y-6">
      <Steps stage={stage} />

      {stage === "enter" && (
        <CollectionSheet
          sheet={sheet}
          drafts={drafts}
          onDraftsChange={setDrafts}
          standards={standards}
          onStandardsChange={setStandards}
          period={period}
          date={date}
          onPeriodChange={onPeriodChange}
          onDateChange={onDateChange}
          issues={issues}
          totals={totals}
          onReview={goReview}
        />
      )}

      {stage === "review" && (
        <CollectionReview
          sheet={sheet}
          drafts={drafts}
          period={period}
          date={date}
          issues={issues}
          totals={totals}
          transactionCount={countTransactions(entries)}
          cashCounted={cashCounted}
          onCashCountedChange={setCashCounted}
          acknowledged={acknowledged}
          onAcknowledgedChange={setAcknowledged}
          submitting={submitting}
          onBack={() => setStage("enter")}
          onEditMember={editMember}
          onSubmit={submit}
        />
      )}

      {stage === "done" && summary && (
        <CollectionResult sheet={sheet} period={period} summary={summary} onContinue={onReload} />
      )}
    </div>
  );
}

/** The server's wording is technical for the one case treasurers will actually hit. */
function friendly(message: string, memberName?: string): string {
  if (/already exists for this operation/i.test(message)) {
    return `Already recorded for this month${memberName ? ` (${memberName})` : ""}. It was posted earlier, so it wasn't posted again.`;
  }
  return message;
}

function Steps({ stage }: { stage: Stage }) {
  const current = STEPS.findIndex((s) => s.stage === stage);
  return (
    <ol className="flex items-center gap-2 text-[13px]" aria-label="Progress">
      {STEPS.map((step, i) => (
        <li key={step.stage} className="flex items-center gap-2">
          <span
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold",
              i < current && "bg-emerald-600 text-white",
              i === current && "bg-navy-900 text-white",
              i > current && "bg-zinc-100 text-zinc-500",
            )}
          >
            {i + 1}
          </span>
          <span className={cn(i === current ? "font-medium text-navy-900" : "text-zinc-500")}>
            {step.label}
          </span>
          {i < STEPS.length - 1 && <span className="mx-1 h-px w-8 bg-zinc-200" />}
        </li>
      ))}
    </ol>
  );
}
