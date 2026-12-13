"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { buttonClasses } from "@/components/ui";

/** Auth-aware call to action; the rest of the marketing page is static. */
export function NavCta({ size = "sm" }: { size?: "sm" | "lg" }) {
  const { user, loading } = useAuth();
  console.log(user);
  if (loading) {
    return <span className={size === "lg" ? "h-11 w-36" : "h-8 w-28"} />;
  }
  return user ? (
    <Link href="/dashboard" className={buttonClasses({ size })}>
      Open dashboard
    </Link>
  ) : (
    <Link href="/login" className={buttonClasses({ size })}>
      Member login
    </Link>
  );
}
