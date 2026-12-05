"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Alert, Button, Field, Icon, Input, buttonClasses } from "@/components/ui";
import { AuthShell } from "@/components/auth-shell";

export function ActivateForm() {
  const searchParams = useSearchParams();
  const tokenFromLink = searchParams.get("token") ?? "";
  const [token, setToken] = useState(tokenFromLink);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/activate", { token, password });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Activation failed");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <AuthShell
        title="You're all set"
        description="Your password has been set. You can now sign in."
      >
        <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <Icon name="circleCheck" size={18} />
          Account activated
        </div>
        <Link
          href="/login"
          className={buttonClasses({ size: "lg", className: "mt-6 w-full" })}
        >
          Continue to sign in
          <Icon name="arrowRight" size={16} />
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Activate your account"
      description="Choose a password to finish setting up your login."
      footer={
        <>
          Already activated?{" "}
          <Link href="/login" className="font-medium text-navy-900 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        {!tokenFromLink && (
          <Field
            label="Activation token"
            htmlFor="token"
            hint="Paste the token from your invitation."
          >
            <Input
              id="token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="font-mono text-xs"
            />
          </Field>
        )}
        <Field label="New password" htmlFor="password" hint="At least 8 characters.">
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword">
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Activate account
        </Button>
      </form>
    </AuthShell>
  );
}
