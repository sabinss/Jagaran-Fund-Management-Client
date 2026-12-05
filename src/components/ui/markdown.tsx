"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { cn } from "@/lib/cn";
import { Icon } from "./icon";
import { SegmentedControl } from "./field";
import {
  continueList,
  toggleHeading,
  toggleList,
  wrap,
  type Edit,
} from "@/lib/markdown-edit";

// ── Editor ───────────────────────────────────────────────────────────

type ToolKind = "bold" | "italic" | "heading" | "bullets" | "numbers" | "code" | "link";

/** Toolbar buttons. Plain data so the render path never touches refs. */
const TOOLS: Array<{ kind: ToolKind; title: string; label: ReactNode; className?: string }> = [
  { kind: "bold", title: "Bold (Ctrl+B)", label: "B", className: "font-bold" },
  { kind: "italic", title: "Italic (Ctrl+I)", label: "I", className: "italic font-serif" },
  { kind: "heading", title: "Heading", label: "H" },
  { kind: "bullets", title: "Bulleted list", label: "•" },
  { kind: "numbers", title: "Numbered list", label: "1." },
  { kind: "code", title: "Code", label: "</>", className: "font-mono text-[11px]" },
  { kind: "link", title: "Link", label: <Icon name="link" size={14} /> },
];

const TOOL_EDITS: Record<ToolKind, (text: string, start: number, end: number) => Edit> = {
  bold: (t, s, e) => wrap(t, s, e, "**", "**", "bold text"),
  italic: (t, s, e) => wrap(t, s, e, "*", "*", "italic text"),
  heading: (t, s, e) => toggleHeading(t, s, e),
  bullets: (t, s, e) => toggleList(t, s, e, "bullet"),
  numbers: (t, s, e) => toggleList(t, s, e, "numbered"),
  code: (t, s, e) => wrap(t, s, e, "`", "`", "code"),
  link: (t, s, e) => wrap(t, s, e, "[", "](https://)", "link text"),
};

type Mode = "write" | "preview";

export function MarkdownEditor({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  maxLength = 2000,
}: {
  id?: string;
  /** Accessible name for the text area. */
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
}) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>("write");

  /** Apply an edit and put the selection back once React has re-rendered. */
  function commit(edit: Edit | null) {
    if (!edit) return;
    if (edit.text.length > maxLength) return;
    onChange(edit.text);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (el) {
        el.focus();
        el.setSelectionRange(edit.start, edit.end);
      }
    });
  }

  function selection(): { text: string; start: number; end: number } {
    const el = ref.current;
    return {
      text: value,
      start: el?.selectionStart ?? value.length,
      end: el?.selectionEnd ?? value.length,
    };
  }

  function run(fn: (text: string, start: number, end: number) => Edit) {
    if (mode !== "write") setMode("write");
    const s = selection();
    commit(fn(s.text, s.start, s.end));
  }

  function runTool(kind: ToolKind) {
    run(TOOL_EDITS[kind]);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.altKey && (e.key === "b" || e.key === "B")) {
      e.preventDefault();
      run((t, s, en) => wrap(t, s, en, "**", "**", "bold text"));
      return;
    }
    if (mod && !e.altKey && (e.key === "i" || e.key === "I")) {
      e.preventDefault();
      run((t, s, en) => wrap(t, s, en, "*", "*", "italic text"));
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !mod) {
      const el = e.currentTarget;
      // Only continue a list when the caret is at the end of a collapsed selection.
      if (el.selectionStart !== el.selectionEnd) return;
      const edit = continueList(value, el.selectionStart);
      if (edit) {
        e.preventDefault();
        commit(edit);
      }
    }
  }

  const remaining = maxLength - value.length;

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white transition-colors focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-500/15 hover:border-zinc-300">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/70 px-2 py-1.5">
        <div className="flex items-center gap-0.5" role="toolbar" aria-label="Formatting">
          {TOOLS.map((tool) => (
            <button
              key={tool.kind}
              type="button"
              title={tool.title}
              aria-label={tool.title}
              disabled={mode !== "write"}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runTool(tool.kind)}
              className={cn(
                "flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-[13px] text-zinc-600 transition-colors hover:bg-white hover:text-navy-900 hover:ring-1 hover:ring-zinc-200 disabled:opacity-40",
                tool.className,
              )}
            >
              {tool.label}
            </button>
          ))}
        </div>
        <SegmentedControl<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: "write", label: "Write" },
            { value: "preview", label: "Preview" },
          ]}
        />
      </div>

      {mode === "write" ? (
        <textarea
          id={textareaId}
          ref={ref}
          value={value}
          rows={rows}
          aria-label={label}
          placeholder={placeholder}
          onChange={(e) => commit({ text: e.target.value, start: e.target.selectionStart, end: e.target.selectionStart })}
          onKeyDown={handleKeyDown}
          className="block w-full resize-y bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
      ) : (
        <div className="min-h-[7.5rem] px-3 py-2">
          {value.trim() === "" ? (
            <p className="text-sm text-zinc-400">Nothing to preview yet.</p>
          ) : (
            <MarkdownView source={value} />
          )}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-zinc-100 px-3 py-1.5 text-[11px] text-zinc-500">
        <span>Markdown: **bold**, *italic*, lists, [links](https://), `code`</span>
        <span className={cn("tabular-nums", remaining < 100 && "text-amber-700", remaining <= 0 && "text-red-700")}>
          {value.length}/{maxLength}
        </span>
      </div>
    </div>
  );
}

// ── Renderer ─────────────────────────────────────────────────────────

/**
 * Renders saved markdown. Raw HTML in the source is not rendered, and links
 * with unsafe schemes (javascript:, etc.) are dropped by react-markdown.
 */
export function MarkdownView({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  return (
    <div className={cn("markdown-body text-sm leading-relaxed text-zinc-700", className)}>
      <ReactMarkdown components={components}>{source}</ReactMarkdown>
    </div>
  );
}

const components: Components = {
  p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0">{children}</p>,
  h1: ({ children }) => <p className="mt-2 mb-1 font-semibold text-navy-900 first:mt-0">{children}</p>,
  h2: ({ children }) => <p className="mt-2 mb-1 font-semibold text-navy-900 first:mt-0">{children}</p>,
  h3: ({ children }) => <p className="mt-2 mb-1 font-medium text-navy-900 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="my-1 list-disc space-y-0.5 pl-5 marker:text-zinc-400">{children}</ul>,
  ol: ({ children }) => <ol className="my-1 list-decimal space-y-0.5 pl-5 marker:text-zinc-400">{children}</ol>,
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-navy-900">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-1 border-l-2 border-zinc-300 pl-3 text-zinc-500">{children}</blockquote>
  ),
  hr: () => <hr className="my-2 border-zinc-200" />,
  a: ({ href, children }) =>
    href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand-700 underline underline-offset-2 hover:text-brand-800"
      >
        {children}
      </a>
    ) : (
      <span>{children as ReactNode}</span>
    ),
  code: ({ className, children }) =>
    className ? (
      <code className={cn("font-mono text-xs", className)}>{children}</code>
    ) : (
      <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.85em] text-zinc-800">
        {children}
      </code>
    ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-md bg-zinc-100 p-3 text-xs">{children}</pre>
  ),
};
