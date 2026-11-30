import { recognize } from "./recognizer";
import { buildLink } from "./links";
import { overlaps, protectedSpans } from "./markdown";
import type { Settings } from "./settings";
export interface Replacement {
  from: number;
  to: number;
  insert: string;
  sequenceTo?: number;
}
export const MAX_DOCUMENT_LENGTH = 500_000;
export function replacements(
  text: string,
  s: Settings,
  from = 0,
  to = text.length,
): Replacement[] {
  if (text.length > MAX_DOCUMENT_LENGTH)
    throw new Error(
      "Esta primera versión admite notas de hasta 500 000 caracteres.",
    );
  const protectedAreas = protectedSpans(text);
  // Full context is essential: a selection inside a code fence must remain protected.
  return recognize(text, s)
    .filter(
      (r) =>
        r.from >= from && r.to <= to && !overlaps(protectedAreas, r.from, r.to),
    )
    .map((r) => ({
      from: r.from,
      to: r.to,
      insert: `[${r.text}](${buildLink(r, s)})`,
      ...(r.sequenceTo === undefined ? {} : { sequenceTo: r.sequenceTo }),
    }));
}
export function applyReplacements(
  text: string,
  changes: Replacement[],
): string {
  for (const c of [...changes].reverse())
    text = text.slice(0, c.from) + c.insert + text.slice(c.to);
  return text;
}
