"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

/**
 * Catches uncaught render errors below the root layout. Without this, one bad
 * component unmounts the whole app and leaves a blank or frozen screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <h1 className="text-lg font-semibold text-zinc-900">
        Something went wrong on this page
      </h1>
      <p className="max-w-sm text-sm text-zinc-500">
        Your data is safe. Try again, or reload the page if the problem continues.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => reset()}>Try again</Button>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </div>
  );
}
