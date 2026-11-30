// Version-pinned upstream data; no parser grammar or runtime dependency is bundled.
import {
  regexps as Es,
  translations as Counts,
} from "bible-passage-reference-parser/esm/lang/es.js";
import { regexps as En } from "bible-passage-reference-parser/esm/lang/en.js";
import { writeFileSync } from "node:fs";
const c = new Counts().systems.default;
const books = Object.keys(c.order).filter((b) => c.order[b] <= 66); // OSIS order includes apocrypha after Revelation.
const output = {};
for (const [lang, Ctor] of [
  ["es", Es],
  ["en", En],
])
  output[lang] = new Ctor().all_books
    .filter((b) => /[on]/.test(b.testament) && !b.extra && b.osis.length === 1)
    .map((b) => ({
      book: b.osis[0],
      source: b.regexp.source,
      flags: b.regexp.flags,
    }));
writeFileSync(
  "src/data.json",
  JSON.stringify({
    source: "Bible-Passage-Reference-Parser 4.0.0 (MIT)",
    patterns: output,
    chapters: Object.fromEntries(books.map((b) => [b, c.chapters[b]])),
  }),
);
