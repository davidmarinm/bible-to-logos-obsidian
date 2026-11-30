import type { Editor } from "obsidian";
import { replacements } from "./converter";
import type { Settings } from "./settings";
export function convertEditor(
  editor: Editor,
  settings: Settings,
  selectionOnly: boolean,
): number {
  const text = editor.getValue();
  const from = selectionOnly ? editor.posToOffset(editor.getCursor("from")) : 0;
  const to = selectionOnly
    ? editor.posToOffset(editor.getCursor("to"))
    : text.length;
  if (selectionOnly && from === to) return 0;
  const changes = replacements(text, settings, from, to);
  if (changes.length)
    editor.transaction({
      changes: changes.map((c) => ({
        from: editor.offsetToPos(c.from),
        to: editor.offsetToPos(c.to),
        text: c.insert,
      })),
    });
  return changes.length;
}
