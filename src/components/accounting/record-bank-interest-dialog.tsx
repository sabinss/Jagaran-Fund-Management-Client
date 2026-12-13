"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import {
  Alert,
  Button,
  Dialog,
  Field,
  Input,
  useToast,
} from "@/components/ui";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RecordBankInterestDialog({
  open,
  onClose,
  onRecorded,
}: {
  open: boolean;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const toast = useToast();
  const [transactionDate, setTransactionDate] = useState(todayIso);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("Quarterly bank interest");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = Number(amount);
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!validAmount) {
      setError("Enter a valid positive amount.");
      return;
    }
    if (!description.trim()) {
      setError("Enter a short description (e.g. Q1 bank statement interest).");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/accounting/bank-interest", {
        transactionDate,
        amount: parsedAmount.toFixed(2),
        description: description.trim(),
      });
      toast("Bank interest recorded");
      setAmount("");
      setDescription("Quarterly bank interest");
      setTransactionDate(todayIso());
      onRecorded();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to record bank interest",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Record Bank Interest"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="record-bank-interest-form"
            loading={submitting}
          >
            Post Journal Entry
          </Button>
        </>
      }
    >
      <form
        id="record-bank-interest-form"
        onSubmit={handleSubmit}
        className="space-y-4 pt-1"
      >
        <p className="text-xs text-zinc-500">
          Records interest credited by the bank to the group&apos;s bank account.
          This increases Bank Account (1002) and Interest Income (3001) without
          changing any member&apos;s savings or loan balance.
        </p>

        {error && <Alert>{error}</Alert>}

        <Field label="Statement date" htmlFor="bank-interest-date">
          <Input
            id="bank-interest-date"
            type="date"
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            required
          />
        </Field>

        <Field label="Interest amount (Rs.)" htmlFor="bank-interest-amount">
          <Input
            id="bank-interest-amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="e.g. 1500.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </Field>

        <Field label="Description" htmlFor="bank-interest-desc">
          <Input
            id="bank-interest-desc"
            type="text"
            maxLength={255}
            placeholder="e.g. Q1 2027 Bank Interest — Statement"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </Field>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs">
          <p className="mb-1.5 font-medium text-zinc-600">
            Double-entry preview (Dr = Cr)
          </p>
          <div className="flex items-center justify-between text-navy-900">
            <span>Dr · 1002 Bank Account</span>
            <span className="font-semibold tabular-nums">
              {validAmount ? formatMoney(parsedAmount) : "—"}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-emerald-700">
            <span className="pl-3">Cr · 3001 Interest Income</span>
            <span className="font-semibold tabular-nums">
              {validAmount ? formatMoney(parsedAmount) : "—"}
            </span>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
