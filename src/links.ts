import type { Reference } from "./recognizer";
import type { Resource, Settings } from "./settings";
import data from "./data.json";
// Logos Bible datatype identifiers (not inferred from Spanish or OSIS abbreviations).
const ids =
  "Ge Ex Le Nu Dt Jos Jdg Ru 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Ne Es Job Ps Pr Ec So Is Je La Eze Da Ho Joe Am Ob Jon Mic Na Hab Zep Hag Zec Mal Mt Mk Lk Jn Ac Ro 1Co 2Co Ga Eph Php Col 1Th 2Th 1Ti 2Ti Tt Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Re".split(
    " ",
  );
export const LOGOS_BOOKS: Record<string, string> = Object.fromEntries(
  Object.keys(data.chapters).map((b, i) => [b, ids[i]]),
);
export function resolveResource(
  r: Resource,
): { id: string; verseMap: string } | null {
  if (r.choice === "preferred") return null;
  if (r.choice === "esv") return { id: "esv", verseMap: "BibleESV" };
  if (r.choice === "rvr60") return { id: "rvr60", verseMap: "Bible" };
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/.test(r.id) ||
    !/^Bible[A-Za-z0-9]{0,40}$/.test(r.verseMap)
  )
    throw new Error(
      "Recurso o mapa de versículos no válido. Copia los identificadores del enlace de Logos.",
    );
  return { id: r.id, verseMap: r.verseMap };
}
export function buildLink(r: Reference, s: Settings): string {
  const book = LOGOS_BOOKS[r.book];
  if (!book) throw new Error("Libro no admitido");
  let passage = book + r.chapter + (r.verse === undefined ? "" : "." + r.verse);
  if (r.endChapter !== undefined)
    passage +=
      "-" +
      (r.endChapter === r.chapter && r.endVerse !== undefined
        ? r.endVerse
        : r.endChapter + (r.endVerse === undefined ? "" : "." + r.endVerse));
  const resource = resolveResource(r.language === "es" ? s.spanish : s.english);
  if (!resource) return `logosref:Bible.${passage}`;
  return s.directResources
    ? `logosres:${resource.id};ref=${resource.verseMap}.${passage}`
    : `https://ref.ly/logosres/${resource.id}?ref=${resource.verseMap}.${passage}`;
}
