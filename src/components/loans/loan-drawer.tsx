"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import {
  Alert,
  Button,
  Drawer,
  Field,
  Input,
  SegmentedControl,
  Select,
  Textarea,
} from "@/components/ui";

export type LoanType = "NORMAL" | "EMERGENCY";

interface MemberOption {
  id: string;
  memberNumber: number;
  fullName: string;
}

export interface LoanRecord {
  id: string;
  memberId: string;
  memberNumber: number;
  memberName: string;
  loanType: LoanType;
  principalAmount: string;
  interestRate: string;
  status: string;
  purpose: string | null;
  disbursementDate: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
  outstandingBalance: string;
  totalPrincipalPaid: string;
  totalInterestPaid: string;
}

const LOAN_TYPE_OPTIONS: Array<{ value: LoanType; label: string }> = [
  { value: "NORMAL", label: "Normal" },
  { value: "EMERGENCY", label: "Emergency" },
];

export function LoanDrawer({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (loan: LoanRecord) => void;
}) {
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [loanType, setLoanType] = useState<LoanType>("NORMAL");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoanType("NORMAL");
    setError("");
    api
      .getPaginated<MemberOption>("/members?limit=100&status=ACTIVE")
      .then((res) => setMembers(res.data))
      .catch(() => setMembers([]));
  }, [open]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(e.currentTarget);
    const memberId = form.get("memberId") as string;
    const principalAmount = Number(form.get("principalAmount"));
    const interestRate = Number(form.get("interestRate"));
    const purpose = ((form.get("purpose") as string) ?? "").trim();

    if (loanType === "EMERGENCY" && !purpose) {
      setError("Please specify the reason/purpose for an emergency loan.");
      setSaving(false);
      return;
    }

    try {
      const loan = await api.post<LoanRecord>("/loans", {
        memberId,
        loanType,
        principalAmount,
        interestRate,
        ...(purpose ? { purpose } : {}),
      });
      onSaved(loan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create loan");
    } finally {
      setSaving(false);
    }
  }

  const formId = "loan-request-form";
  const isEmergency = loanType === "EMERGENCY";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Request loan"
      description="Submit a new loan request for a member."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            Submit request
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert>{error}</Alert>}

        <Field
          label="Loan type"
          hint={
            isEmergency
              ? "For urgent medical or family needs. Purpose is required."
              : "Standard group loan for general needs."
          }
        >
          <SegmentedControl
            value={loanType}
            onChange={setLoanType}
            options={LOAN_TYPE_OPTIONS}
          />
        </Field>

        <Field label="Member" htmlFor="memberId">
          <Select id="memberId" name="memberId" required>
            <option value="">Select a member…</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                #{m.memberNumber} — {m.fullName}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Principal amount (Rs)" htmlFor="principalAmount">
            <Input
              id="principalAmount"
              name="principalAmount"
              type="number"
              required
              min={1}
              max={9999999}
              step="0.01"
              placeholder="e.g. 50000"
              className="tabular-nums"
            />
          </Field>
          <Field label="Interest rate (%)" htmlFor="interestRate">
            <Input
              id="interestRate"
              name="interestRate"
              type="number"
              required
              min={0}
              max={100}
              step="0.01"
              placeholder={isEmergency ? "e.g. 1" : "e.g. 2"}
              className="tabular-nums"
            />
          </Field>
        </div>

        <Field label="Purpose" htmlFor="purpose" optional={!isEmergency}>
          <Textarea
            id="purpose"
            name="purpose"
            required={isEmergency}
            maxLength={255}
            rows={2}
            placeholder={
              isEmergency
                ? "e.g. Medical treatment, urgent family emergency…"
                : "e.g. House renovation, business, education…"
            }
          />
        </Field>
      </form>
    </Drawer>
  );
}
