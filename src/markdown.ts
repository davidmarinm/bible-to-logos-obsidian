import { parser } from "@lezer/markdown";
export interface Span {
  from: number;
  to: number;
}
export function protectedSpans(text: string): Span[] {
  const spans: Span[] = [];
  const add = (from: number, to: number) => spans.push({ from, to });
  parser.parse(text).iterate({
    enter(node) {
      if (
        /^(FencedCode|CodeBlock|InlineCode|Link|Image|LinkReference|HTMLBlock|HTMLTag|Autolink|Escape)$/.test(
          node.name,
        )
      ) {
        add(node.from, node.to);
        return false;
      }
    },
  });
  // Obsidian extensions. Unfinished constructs are protected to EOF conservatively.
  const yaml = /^(?:\uFEFF)?---[\t ]*\r?\n/.exec(text);
  if (yaml) {
    const end = /^(?:---|\.\.\.)[\t ]*\r?$/gm;
    end.lastIndex = yaml[0].length;
    const m = end.exec(text);
    add(0, m ? m.index + m[0].length : text.length);
  }
  for (const [open, close] of [
    ["%%", "%%"],
    ["[[", "]]"],
    ["<!--", "-->"],
    ["$$", "$$"],
  ] as const) {
    let i = 0;
    while ((i = text.indexOf(open, i)) !== -1) {
      const e = text.indexOf(close, i + open.length);
      const end = e === -1 ? text.length : e + close.length;
      add(i, end);
      i = end;
    }
  }
  // All bracketed labels, even unresolved references, and unfinished links.
  const stack: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") {
      i++;
      continue;
    }
    if (text[i] === "[") stack.push(i);
    if (text[i] === "]" && stack.length) {
      const start = stack.pop()!;
      let end = i + 1;
      if (text[end] === "(") {
        let depth = 1;
        end++;
        while (end < text.length && depth) {
          if (text[end] === "\\") {
            end += 2;
            continue;
          }
          if (text[end] === "(") depth++;
          if (text[end] === ")") depth--;
          end++;
        }
      }
      add(start, end);
    }
  }
  for (const i of stack) add(i, text.length);
  // Inline math, bare URLs, and Obsidian inline field values.
  for (const re of [
    /\$(?!\$)(?:\\.|[^$\n])*\$/g,
    /\b(?:https?:\/\/|obsidian:|logosres:|logosref:)[^\s<>]+/gi,
    /^.*::.*$/gm,
  ])
    for (const m of text.matchAll(re)) add(m.index!, m.index! + m[0].length);
  for (const m of text.matchAll(
    /^ {0,3}\[[^\]\n]+\]:[^\n]*(?:\n[\t ]+[^\n]*)*/gm,
  ))
    add(m.index!, m.index! + m[0].length);
  for (const m of text.matchAll(/<([a-z][\w:-]*)\b[^>]*>/gi)) {
    if (
      /\/\s*>$/.test(m[0]) ||
      /^(?:br|hr|img|input|meta|link|wbr|area|base|embed|source|track|param|col)$/i.test(
        m[1],
      )
    )
      continue;
    const endTag = new RegExp("</" + m[1] + "\\s*>", "gi");
    endTag.lastIndex = m.index! + m[0].length;
    const end = endTag.exec(text);
    add(m.index!, end ? end.index + end[0].length : text.length);
  }
  for (const m of text.matchAll(/`+/g))
    if (!overlaps(spans, m.index!, m.index! + m[0].length)) {
      add(m.index!, text.length);
      break;
    }
  spans.sort((a, b) => a.from - b.from);
  const merged: Span[] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span.from <= last.to) last.to = Math.max(last.to, span.to);
    else merged.push({ ...span });
  }
  return merged;
}
export function overlaps(spans: Span[], from: number, to: number): boolean {
  return spans.some((s) => s.from < to && s.to > from);
}
