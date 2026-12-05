"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

/** Esc-to-close, body scroll lock and initial focus shared by overlays. */
function useOverlay(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const focusTarget =
      panel?.querySelector<HTMLElement>("[data-autofocus]") ??
      panel?.querySelector<HTMLElement>(
        "input:not([type=hidden]):not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled])",
      ) ??
      panel?.querySelector<HTMLElement>("button");
    focusTarget?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCloseRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return panelRef;
}

/** Slide-over panel from the right, used for create/edit forms. */
export function Drawer({
  open,
  onClose,
  title,
  description,
  footer,
  width = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  width?: "md" | "lg";
  children: ReactNode;
}) {
  const panelRef = useOverlay(open, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/25 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full animate-slide-in-right flex-col border-l border-zinc-200 bg-white shadow-2xl shadow-zinc-950/10",
          width === "lg" ? "max-w-xl" : "max-w-md",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
            {description && (
              <p className="mt-0.5 text-[13px] text-zinc-500">{description}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            icon="x"
            onClick={onClose}
            aria-label="Close"
          />
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-6 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Centered modal for confirmations and short prompts. */
export function Dialog({
  open,
  onClose,
  title,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const panelRef = useOverlay(open, onClose);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[18vh]"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 animate-fade-in bg-navy-950/25 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className="relative w-full max-w-md animate-pop-in rounded-xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-950/10"
      >
        <div className="px-5 pt-5">
          <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
          <div className="mt-2 text-sm leading-6 text-zinc-600">{children}</div>
        </div>
        {footer && (
          <div className="mt-5 flex justify-end gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
