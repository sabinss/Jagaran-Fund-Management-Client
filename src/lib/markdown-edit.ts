/**
 * Text transforms for the markdown editor's toolbar and list shortcuts.
 * Pure functions: each takes the text and the selection and returns the new
 * text plus where the selection should land. No DOM, no React.
 */

export interface Edit {
  text: string;
  start: number;
  end: number;
}

/** Wrap the selection, e.g. **bold**. With no selection, inserts a placeholder. */
export function wrap(
  text: string,
  start: number,
  end: number,
  before: string,
  after: string,
  placeholder: string,
): Edit {
  const selected = text.slice(start, end) || placeholder;
  const next = text.slice(0, start) + before + selected + after + text.slice(end);
  return {
    text: next,
    start: start + before.length,
    end: start + before.length + selected.length,
  };
}

export function toggleList(
  text: string,
  start: number,
  end: number,
  kind: "bullet" | "numbered",
): Edit {
  const isMarker = (l: string) =>
    kind === "bullet" ? /^- /.test(l) : /^\d+\. /.test(l);
  const strip = (l: string) =>
    kind === "bullet" ? l.replace(/^- /, "") : l.replace(/^\d+\. /, "");

  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  let lineEnd = text.indexOf("\n", end);
  if (lineEnd === -1) lineEnd = text.length;

  const lines = text.slice(lineStart, lineEnd).split("\n");
  const content = lines.filter((l) => l.trim() !== "");
  const allMarked = content.length > 0 && content.every(isMarker);

  let n = 0;
  const out = lines.map((l) => {
    if (l.trim() === "") return l;
    if (allMarked) return strip(l);
    n += 1;
    return kind === "bullet" ? `- ${l}` : `${n}. ${l}`;
  });

  const replaced = out.join("\n");
  return {
    text: text.slice(0, lineStart) + replaced + text.slice(lineEnd),
    start: lineStart,
    end: lineStart + replaced.length,
  };
}

export function toggleHeading(text: string, start: number, end: number): Edit {
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  let lineEnd = text.indexOf("\n", end);
  if (lineEnd === -1) lineEnd = text.length;
  const lines = text.slice(lineStart, lineEnd).split("\n");
  const allHeading = lines.every((l) => l.trim() === "" || /^#{1,3} /.test(l));
  const replaced = lines
    .map((l) => {
      if (l.trim() === "") return l;
      if (allHeading) return l.replace(/^#{1,3} /, "");
      return `## ${l.replace(/^#{1,3} /, "")}`;
    })
    .join("\n");
  return {
    text: text.slice(0, lineStart) + replaced + text.slice(lineEnd),
    start: lineStart,
    end: lineStart + replaced.length,
  };
}

/**
 * Enter inside a list keeps the list going: "- item" + Enter -> new "- " line.
 * Enter on an empty list item ends the list.
 */
export function continueList(text: string, caret: number): Edit | null {
  const lineStart = text.lastIndexOf("\n", caret - 1) + 1;
  const line = text.slice(lineStart, caret);
  const match = /^(\s*)(- |\d+\. )(.*)$/.exec(line);
  if (!match) return null;

  const [, indent = "", marker = "", body = ""] = match;

  if (body.trim() === "") {
    // Empty item: drop the marker and leave the list.
    return {
      text: text.slice(0, lineStart) + text.slice(caret),
      start: lineStart,
      end: lineStart,
    };
  }

  const nextMarker = /^\d+\. $/.test(marker)
    ? `${Number(marker.replace(". ", "")) + 1}. `
    : marker;
  // Text after the caret moves onto the new item; drop the spaces that followed the old split point.
  const rest = text.slice(caret).replace(/^ +/, "");
  const insert = `\n${indent}${nextMarker}`;
  return {
    text: text.slice(0, caret) + insert + rest,
    start: caret + insert.length,
    end: caret + insert.length,
  };
}
