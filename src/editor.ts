import { EditorState, Transaction } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { replacements, MAX_DOCUMENT_LENGTH } from "./converter";
import type { Settings } from "./settings";
/** Runs in the SAME transaction as the terminator: history and cursor mapping stay native. */
export function automaticConversion(getSettings: () => Settings): Extension {
  return EditorState.transactionFilter.of((tr) => {
    const s = getSettings();
    if (
      !s.automatic ||
      !tr.docChanged ||
      !tr.isUserEvent("input") ||
      tr.isUserEvent("input.paste") ||
      tr.isUserEvent("input.drop") ||
      tr.isUserEvent("input.type.compose") ||
      tr.newDoc.length > MAX_DOCUMENT_LENGTH ||
      tr.startState.selection.ranges.length !== 1 ||
      !tr.startState.selection.main.empty
    )
      return tr;
    let boundary = -1,
      count = 0;
    tr.changes.iterChanges((a, b, c, d, inserted) => {
      count++;
      const insertedText = inserted.toString();
      if (a === b && /^[\n!?)。]$/.test(insertedText)) boundary = c;
    });
    if (count !== 1 || boundary < 0 || !tr.newSelection.main.empty) return tr;
    const text = tr.newDoc.toString();
    // A delimiter immediately before an existing suffix must not split a reference.
    if (/^[\p{L}\p{N}:.,–—-]/u.test(text.slice(boundary + 1))) return tr;
    try {
      const lineStart = text.lastIndexOf("\n", Math.max(0, boundary - 1)) + 1;
      const changes = replacements(text, s, lineStart, boundary).filter((c) =>
        /^[\t \u00a0]*$/.test(text.slice(c.sequenceTo ?? c.to, boundary)),
      );
      return changes.length ? [tr, { changes, sequential: true }] : tr;
    } catch {
      return tr;
    } // Invalid custom settings never interrupt typing; manual command reports them.
  });
}
