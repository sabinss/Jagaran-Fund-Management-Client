"use client";

import { useEffect, useRef } from "react";

/**
 * Tiny action bus so the command bar can trigger page-level UI (e.g. open
 * the "new member" drawer) even when the target page is not mounted yet.
 */
export type CommandAction = "new-member" | "new-user";

const EVENT = "kosh:command-action";
let pending: CommandAction | null = null;

export function requestAction(action: CommandAction) {
  pending = action;
  window.dispatchEvent(new CustomEvent<CommandAction>(EVENT, { detail: action }));
}

export function useCommandAction(action: CommandAction, handler: () => void) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (pending === action) {
      pending = null;
      handlerRef.current();
    }
    function onAction(e: Event) {
      if ((e as CustomEvent<CommandAction>).detail === action) {
        pending = null;
        handlerRef.current();
      }
    }
    window.addEventListener(EVENT, onAction);
    return () => window.removeEventListener(EVENT, onAction);
  }, [action]);
}
