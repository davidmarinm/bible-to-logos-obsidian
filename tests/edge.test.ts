import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { DEFAULT_SETTINGS } from "../src/settings";
import { recognize } from "../src/recognizer";
import {
  applyReplacements,
  replacements,
  MAX_DOCUMENT_LENGTH,
} from "../src/converter";
import data from "../src/data.json";
const cfg = () => structuredClone(DEFAULT_SETTINGS);
const enAbbreviations: Record<string, string> = {
  Gen: "Gen",
  Exod: "Exod",
  Lev: "Lev",
  Num: "Num",
  Deut: "Deut",
  Josh: "Josh",
  Judg: "Judg",
  Rth: "Ruth",
  "I Sam.": "1Sam",
  "II Sam": "2Sam",
  "1 Kgs": "1Kgs",
  "2 Kgs": "2Kgs",
  "1 Chr": "1Chr",
  "2 Chr": "2Chr",
  Ezra: "Ezra",
  Neh: "Neh",
  Esth: "Esth",
  Jb: "Job",
  Ps: "Ps",
  Prov: "Prov",
  Eccl: "Eccl",
  Song: "Song",
  Isa: "Isa",
  Jer: "Jer",
  Lam: "Lam",
  Ezek: "Ezek",
  Dan: "Dan",
  Hos: "Hos",
  Joel: "Joel",
  Amos: "Amos",
  Obad: "Obad",
  Jonah: "Jonah",
  Mic: "Mic",
  Nah: "Nah",
  Hab: "Hab",
  Zeph: "Zeph",
  Hag: "Hag",
  Zech: "Zech",
  Mal: "Mal",
  Matt: "Matt",
  Mk: "Mark",
  Lk: "Luke",
  Jn: "John",
  Acts: "Acts",
  Rom: "Rom",
  "1 Cor": "1Cor",
  "2 Cor": "2Cor",
  Gal: "Gal",
  Eph: "Eph",
  Phil: "Phil",
  Col: "Col",
  "1 Thess": "1Thess",
  "2 Thess": "2Thess",
  "1 Tim": "1Tim",
  "2 Tim": "2Tim",
  Titus: "Titus",
  Phlm: "Phlm",
  Heb: "Heb",
  Jas: "Jas",
  "1 Pet": "1Pet",
  "2 Pet": "2Pet",
  "1 Jn": "1John",
  "2 Jn": "2John",
  "3 Jn": "3John",
  Jude: "Jude",
  Rev: "Rev",
};
for (const [alias, book] of Object.entries(enAbbreviations))
  test(`abreviación inglesa ${alias}`, () => {
    const c = cfg();
    c.languages = ["en"];
    const refs = recognize(alias + " 1:1", c);
    assert.equal(refs.length, 1);
    assert.equal(refs[0].book, book);
  });
for (const raw of [
  "`Juan 3:16",
  "[x](Juan 3:16",
  "<span>Juan 3:16</span>",
  '<a href="x">Juan 3:16</a>',
  "\\Juan 3:16",
  "[[destino|Juan 3:16]]",
  '[Juan 3:16](x "Génesis 1:1")',
  "[id]: Juan 3:16",
  "Juan 3:16-4:999",
  "Juan 3:16-4:2-8",
  "Juan 3:16.17",
  "Juan 3:16 17",
  "Juan 3:16ff",
  "2 Juan 1:14",
  "https://example.com/Juan 3:16",
])
  test(`caso límite ${raw}`, () =>
    assert.equal(replacements(raw, cfg()).length, 0));
test("capítulos y versículos extremos de los 66 libros", () => {
  const c = cfg();
  c.languages = ["en"];
  for (const [book, chapters] of Object.entries(data.chapters)) {
    const last = chapters.length,
      verse = chapters[last - 1];
    assert.equal(recognize(`${book} ${last}:${verse}`, c).length, 1, book);
    assert.equal(
      recognize(`${book} ${last}:${verse + 1}`, c).length,
      0,
      book + " invalid verse",
    );
    assert.equal(
      recognize(`${book} ${last + 1}:1`, c).length,
      0,
      book + " invalid chapter",
    );
  }
});
test("ref. junto a puntuación y texto visible exacto", () => {
  for (const raw of [
    "(Juan 3:16)",
    "«Juan 3:16»",
    "**Juan 3:16**",
    "> Juan 3:16",
    "- Juan 3:16",
    "| Juan 3:16 |",
    "🙂 Juan 3:16",
  ])
    assert.equal(replacements(raw, cfg()).length, 1, raw);
});
test("límite de tamaño explícito", () =>
  assert.throws(
    () => replacements("a".repeat(MAX_DOCUMENT_LENGTH + 1), cfg()),
    /500 000/,
  ));
test("documento grande mixto: conservación e idempotencia", () => {
  const text =
    "Texto normal. Juan 3:16. `Juan 3:16` [ya](https://example.org)\n".repeat(
      1000,
    );
  const t = performance.now();
  const cs = replacements(text, cfg());
  const output = applyReplacements(text, cs);
  assert.equal(cs.length, 1000);
  assert.equal(replacements(output, cfg()).length, 0);
  console.log(
    `Rendimiento: ${text.length} caracteres, ${cs.length} referencias, ${(performance.now() - t).toFixed(1)} ms (con segunda pasada).`,
  );
});
test("500 entradas pseudoaleatorias preservan texto e idempotencia", () => {
  let seed = 42;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed;
  };
  for (let i = 0; i < 500; i++) {
    const raw = `Prefijo ${rand() % 100} Juan ${rand() % 25}:${rand() % 60} sufijo`;
    const cs = replacements(raw, cfg());
    const out = applyReplacements(raw, cs);
    assert.equal(replacements(out, cfg()).length, 0);
    if (cs.length)
      assert.ok(out.includes(`[${raw.slice(cs[0].from, cs[0].to)}](`));
  }
});
test("acentos Unicode descompuestos y offsets originales", () => {
  const text = "🙂 Ge\u0301nesis 1:1 y E\u0301xodo 1:1";
  const cs = replacements(text, cfg());
  assert.equal(cs.length, 2);
  assert.equal(cs[0].from, 3);
  assert.equal(cs[0].to, 15);
  const out = applyReplacements(text, cs);
  assert.ok(out.includes("[Ge\u0301nesis 1:1]"));
  assert.ok(out.includes("[E\u0301xodo 1:1]"));
  assert.equal(replacements(out, cfg()).length, 0);
});
test("RVR60 rechaza 3 Juan 1:15 y acepta 1:14; ESV usa 15", () => {
  const c = cfg();
  c.spanish.choice = "rvr60";
  assert.equal(recognize("3 Juan 1:15", c).length, 0);
  assert.equal(recognize("3 Juan 1:14", c).length, 1);
  c.spanish.choice = "esv";
  assert.equal(recognize("3 Juan 1:15", c).length, 1);
});
test("números romanos en minúsculas", () => {
  assert.equal(recognize("ii cor 1:1", cfg())[0].book, "2Cor");
  assert.equal(recognize("iii jn 1:1", cfg())[0].book, "3John");
});
test("no confunde un número ordinal de salmo con el nombre del libro", () => {
  assert.equal(recognize("23.º Salmo 1:1", cfg()).length, 0);
});
