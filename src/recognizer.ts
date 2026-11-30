import data from "./data.json";
import type { Language, Settings } from "./settings";
export interface Reference {
  from: number;
  to: number;
  text: string;
  book: string;
  chapter: number;
  verse?: number;
  endChapter?: number;
  endVerse?: number;
  language: Language;
  sequenceTo?: number;
}
const compile = (ps: Array<{ book: string; source: string; flags: string }>) =>
  ps.map((p) => ({ ...p, re: new RegExp(p.source, p.flags) }));
const patterns = {
  es: compile(data.patterns.es),
  en: compile(data.patterns.en),
};
// Used only to keep bare abbreviated chapters conservative; recognition is upstream data.
const fullNames = new Set(
  "Génesis|Genesis|Éxodo|Exodus|Levítico|Leviticus|Números|Numbers|Deuteronomio|Deuteronomy|Josué|Joshua|Jueces|Judges|Rut|Ruth|Samuel|Reyes|Kings|Crónicas|Chronicles|Esdras|Ezra|Nehemías|Nehemiah|Ester|Esther|Job|Salmos|Salmo|Psalms|Psalm|Proverbios|Proverbs|Eclesiastés|Ecclesiastes|Cantares|Cantar de los Cantares|Song of Solomon|Song of Songs|Isaías|Isaiah|Jeremías|Jeremiah|Lamentaciones|Lamentations|Ezequiel|Ezekiel|Daniel|Oseas|Hosea|Joel|Amós|Amos|Abdías|Obadiah|Jonás|Jonah|Miqueas|Micah|Nahúm|Nahum|Habacuc|Habakkuk|Sofonías|Zephaniah|Hageo|Haggai|Zacarías|Zechariah|Malaquías|Malachi|Mateo|Matthew|Marcos|Mark|Lucas|Luke|Juan|John|Hechos|Hechos de los Apóstoles|Acts|Romanos|Romans|Corintios|Corinthians|Gálatas|Galatians|Efesios|Ephesians|Filipenses|Philippians|Colosenses|Colossians|Tesalonicenses|Thessalonians|Timoteo|Timothy|Tito|Titus|Filemón|Philemon|Hebreos|Hebrews|Santiago|James|Pedro|Peter|Judas|Jude|Apocalipsis|Revelation"
    .split("|")
    .map(normalize),
);
function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
function isFullName(s: string): boolean {
  return fullNames.has(
    normalize(s)
      .replace(/^(?:[123]\.?[ºo]?\s*|i{1,3}\.?\s+)/, "")
      .replace(/\.$/, ""),
  );
}
const numbers =
  /^(\d{1,3})(?:[\t \u00a0]*[:.][\t \u00a0]*(\d{1,3}))?(?:[\t \u00a0]*[-–—][\t \u00a0]*(\d{1,3})(?:[\t \u00a0]*[:.][\t \u00a0]*(\d{1,3}))?)?/;
const exclusiveEnglish = new Set(
  "Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Kings|Chronicles|Ezra|Nehemiah|Esther|Psalms|Psalm|Proverbs|Ecclesiastes|Song of Solomon|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Hosea|Obadiah|Jonah|Micah|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation"
    .split("|")
    .map(normalize),
);
const counts = data.chapters as Record<string, number[]>;
function scan(text: string, settings: Settings): Reference[] {
  const found: Reference[] = [];
  const shadow = text.replace(
    /(?<![\p{L}\p{N}])I{1,3}\.?[\t \u00a0]+(?=\p{L})/giu,
    (m) => String((m.match(/I/gi) || []).length) + " ".repeat(m.length - 1),
  );
  const order = [
    settings.sharedLanguage,
    settings.sharedLanguage === "es" ? "en" : "es",
  ] as Language[];
  for (const language of order.filter((l) => settings.languages.includes(l)))
    for (const p of patterns[language]) {
      p.re.lastIndex = 0;
      for (const m of shadow.matchAll(p.re)) {
        const matched = m[1];
        if (!/^[123]/.test(p.book) && /^\d/.test(matched ?? "")) continue;
        if (!matched) continue;
        const alias = text.slice(m.index!, m.index! + m[0].length);
        if (
          language === "es" &&
          exclusiveEnglish.has(normalize(alias).replace(/^[123]\s*/, ""))
        )
          continue;
        const letters = alias.replace(/[^\p{L}]/gu, "");
        if (
          (letters.length < 2 && !/^[123]/.test(alias)) ||
          (/^(?:is|am|he|so|la|es)$/i.test(letters) &&
            letters === letters.toLowerCase())
        )
          continue;
        const from = m.index! + m[0].indexOf(matched),
          afterBook = from + alias.length;
        // Require separation from prose/URLs and between book and chapter. No cross-line names.
        if (
          /[\r\n]/.test(alias) ||
          /[\p{L}\p{N}_/#@\\]/u.test(text[from - 1] ?? "")
        )
          continue;
        if (
          !/^[123]/.test(p.book) &&
          /(?:\d{1,3}(?:\.[ºªo]|[ºªo])?|I{1,3})\.?[\t \u00a0]+$/i.test(
            text.slice(Math.max(0, from - 20), from),
          )
        )
          continue;
        const gap = /^\.?[\t \u00a0]+/.exec(text.slice(afterBook));
        if (!gap) continue;
        const numericFrom = afterBook + gap[0].length;
        let chapters = counts[p.book];
        if (!chapters) continue;
        const selected =
          language === "es" ? settings.spanish : settings.english;
        if (selected.choice === "rvr60" && p.book === "3John") chapters = [14];
        const valid = (c: number, v?: number) =>
          c >= 1 &&
          c <= chapters.length &&
          (v === undefined || (v >= 1 && v <= chapters[c - 1]));
        const parts: Reference[] = [];
        let position = numericFrom,
          invalid = false;
        let separator: "," | ";" | undefined;
        while (true) {
          const n = numbers.exec(text.slice(position));
          if (!n || (parts.length > 0 && !n[2] && separator !== ",")) {
            invalid = true;
            break;
          }
          const to = position + n[0].length;
          let chapter = +n[1],
            verse = n[2] ? +n[2] : undefined;
          if (parts.length > 0 && !n[2]) {
            const previous = parts[parts.length - 1];
            if (previous.verse === undefined) {
              invalid = true;
              break;
            }
            chapter = previous.endChapter ?? previous.chapter;
            verse = +n[1];
          }
          const endChapter = n[3]
            ? n[4]
              ? +n[3]
              : verse
                ? chapter
                : +n[3]
            : undefined;
          const endVerse = n[3] && verse ? (n[4] ? +n[4] : +n[3]) : undefined;
          if (
            (n[4] && !verse) ||
            (!verse && !settings.abbreviatedChapters && !isFullName(alias)) ||
            !valid(chapter, verse) ||
            (endChapter !== undefined &&
              (!valid(endChapter, endVerse) ||
                endChapter < chapter ||
                (endChapter === chapter &&
                  endVerse !== undefined &&
                  endVerse < verse!)))
          ) {
            invalid = true;
            break;
          }
          const tail = text.slice(to);
          // No silent truncation of incomplete/unsupported numeric continuations.
          if (
            /^[\p{L}\p{M}\p{N}_]/u.test(tail) ||
            /^[\t \u00a0]*[:/–—-]/.test(tail) ||
            /^[\t \u00a0]*\.[\t \u00a0]*\d/.test(tail) ||
            /^[\t \u00a0]*[,;][\t \u00a0]*[,;:]/.test(tail) ||
            /^[\t \u00a0]+\d/.test(tail) ||
            /^[\t \u00a0]*(?:ss?\.|ff\b)/i.test(tail)
          ) {
            invalid = true;
            break;
          }
          const partFrom = parts.length ? position : from;
          parts.push({
            from: partFrom,
            to,
            text: text.slice(partFrom, to),
            book: p.book,
            chapter,
            verse,
            endChapter,
            endVerse,
            language,
          });
          const continuation = /^[\t \u00a0]*([;,])[\t \u00a0]*(?=\d)/.exec(
            tail,
          );
          if (!continuation) break;
          // Semicolons require chapter:verse; commas also accept verses of the current chapter.
          separator = continuation[1] as "," | ";";
          position = to + continuation[0].length;
        }
        if (!invalid) {
          const sequenceTo =
            parts.length > 1 ? parts[parts.length - 1].to : undefined;
          found.push(
            ...parts.map((part) => ({
              ...part,
              ...(sequenceTo === undefined ? {} : { sequenceTo }),
            })),
          );
        }
      }
    }
  found.sort((a, b) => a.from - b.from || b.to - a.to);
  const result: Reference[] = [];
  let lastEnd = -1;
  for (const r of found)
    if (r.from >= lastEnd) {
      result.push(r);
      lastEnd = r.to;
    }
  return result;
}

// Normalize accents for matching while preserving exact source offsets and visible text.
export function recognize(original: string, settings: Settings): Reference[] {
  const normalized = original.normalize("NFC");
  if (normalized === original) return scan(original, settings);
  const boundaries: number[] = [0];
  for (const m of original.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    const part = m[0].normalize("NFC");
    for (let i = 1; i <= part.length; i++)
      boundaries.push(m.index! + (i === part.length ? m[0].length : i));
  }
  return scan(normalized, settings).map((r) => {
    const from = boundaries[r.from],
      to = boundaries[r.to];
    return {
      ...r,
      from,
      to,
      text: original.slice(from, to),
      ...(r.sequenceTo === undefined
        ? {}
        : { sequenceTo: boundaries[r.sequenceTo] }),
    };
  });
}
