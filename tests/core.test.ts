import { test } from "node:test";
import assert from "node:assert/strict";
import { recognize } from "../src/recognizer";
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/settings";
import { buildLink, LOGOS_BOOKS } from "../src/links";
import { applyReplacements, replacements } from "../src/converter";
import { osis, es, en, abbreviations } from "./fixtures";
const s = () => structuredClone(DEFAULT_SETTINGS);
for (const [lang, names] of [
  ["es", es],
  ["en", en],
] as const)
  names.forEach((name, i) =>
    test(`${lang}: ${name} 1:1`, () => {
      const settings = s();
      settings.languages = [lang];
      const r = recognize(name + " 1:1", settings);
      assert.equal(r.length, 1);
      assert.equal(r[0].book, osis[i]);
      assert.equal(r[0].text, name + " 1:1");
      assert.equal(
        buildLink(r[0], settings),
        `logosref:Bible.${LOGOS_BOOKS[osis[i]]}1.1`,
      );
    }),
  );
for (const [alias, book] of Object.entries(abbreviations))
  test(`abreviación ${alias}`, () => {
    const r = recognize(alias + " 1:1", s());
    assert.equal(r.length, 1);
    assert.equal(r[0].book, book);
  });
for (const [raw, dest] of Object.entries({
  "Juan 3:16": "Jn3.16",
  "Juan 3.16": "Jn3.16",
  "Jn. 3:16": "Jn3.16",
  "Génesis 1:1-5": "Ge1.1-5",
  "Salmos 23": "Ps23",
  "1 Corintios 13:4-7": "1Co13.4-7",
  "Apocalipsis 2:1-3:5": "Re2.1-3.5",
  "Juan 3-4": "Jn3-4",
  "JUAN\t3 : 16 – 4 : 2": "Jn3.16-4.2",
  "génesis 1.1": "Ge1.1",
  "1º Samuel 1:1": "1Sa1.1",
  "1Samuel 1:1": "1Sa1.1",
  "1. Corintios 1:1": "1Co1.1",
  "Judas 1": "Jud1",
  "Judas 1:25": "Jud1.25",
}))
  test(`formato ${raw}`, () => {
    const r = recognize(raw, s());
    assert.equal(r.length, 1);
    assert.equal(buildLink(r[0], s()), "logosref:Bible." + dest);
  });
for (const raw of [
  "Juan 0:1",
  "Juan 3:0",
  "Juan 22:1",
  "Juan 3:999",
  "Juan 3:16-999",
  "Juan 4:2-3:1",
  "Juan 3:17-16",
  "Judas 2",
  "Judas 25",
  "Juan 3:",
  "Juan 3:16-",
  "Juan 3:16a",
  "Juan 3:16xyz",
  "Juan 3:16; 17",
  "Juan 3:16 ss.",
  "Juan 3:16/17",
  "abcJuan 3:16",
  "https://x/Juan 3:16",
  "she is 2 cool",
  "he 3:16",
  "es 2",
  "S 1:1",
  "Jn 3",
  "Juan3:16",
  "3:16",
  "Tobías 1:1",
])
  test(`rechaza ${raw}`, () => assert.equal(replacements(raw, s()).length, 0));
const protectedTexts = [
  "[Juan 3:16](https://example.org)",
  "![Juan 3:16](foto.png)",
  "[Juan 3:16][id]",
  "[[Juan 3:16]]",
  "`Juan 3:16`",
  "`` Juan 3:16 ``",
  "```js\nJuan 3:16\n```",
  "~~~\nJuan 3:16\n~~~",
  "    Juan 3:16",
  "---\ntexto: Juan 3:16\n---",
  "%% Juan 3:16 %%",
  "<!-- Juan 3:16 -->",
  "<div>\nJuan 3:16\n</div>",
  '<a title="Juan 3:16">x</a>',
  "$Juan 3:16$",
  "$$\nJuan 3:16\n$$",
  "campo:: Juan 3:16",
  "[algo Juan 3:16",
  "```\nJuan 3:16",
];
for (const raw of protectedTexts)
  test(`protección ${raw.slice(0, 35)}`, () =>
    assert.equal(replacements(raw, s()).length, 0));
test("conserva texto y es idempotente", () => {
  const raw = "Lee **Jn. 3:16** y Génesis 1.1.";
  const linked = applyReplacements(raw, replacements(raw, s()));
  assert.equal(
    linked,
    "Lee **[Jn. 3:16](logosref:Bible.Jn3.16)** y [Génesis 1.1](logosref:Bible.Ge1.1).",
  );
  assert.equal(replacements(linked, s()).length, 0);
});
test("selección usa contexto del documento completo", () => {
  const raw = "```\nJuan 3:16\n```\nJuan 3:16";
  assert.equal(replacements(raw, s(), 4, 13).length, 0);
  assert.equal(replacements(raw, s(), 18).length, 1);
  assert.equal(replacements("Juan 3:16", s(), 1, 9).length, 0);
});
test("idiomas y preferencia compartida", () => {
  const cfg = s();
  assert.equal(recognize("Revelation 2:1", cfg).length, 0);
  cfg.languages = ["en"];
  assert.equal(recognize("Apocalipsis 2:1", cfg).length, 0);
  cfg.languages = ["es", "en"];
  cfg.sharedLanguage = "en";
  assert.equal(recognize("Gen 1:1", cfg)[0].language, "en");
  cfg.sharedLanguage = "es";
  assert.equal(recognize("Gen 1:1", cfg)[0].language, "es");
  cfg.languages = [];
  assert.equal(recognize("Juan 3:16", cfg).length, 0);
});
test("versiones separadas y personalizada válida", () => {
  const cfg = s();
  cfg.languages = ["es", "en"];
  cfg.english.choice = "esv";
  cfg.spanish.choice = "rvr60";
  let refs = recognize("Juan 3:16 y John 3:16", cfg);
  assert.equal(
    buildLink(refs[0], cfg),
    "https://ref.ly/logosres/rvr60?ref=Bible.Jn3.16",
  );
  assert.equal(
    buildLink(refs[1], cfg),
    "https://ref.ly/logosres/esv?ref=BibleESV.Jn3.16",
  );
  cfg.spanish = {
    choice: "custom",
    id: "test-resource",
    verseMap: "BibleRVR60",
  };
  assert.match(
    buildLink(refs[0], cfg),
    /test-resource\?ref=BibleRVR60.Jn3.16$/,
  );
  cfg.spanish.id = "bad)?url=x";
  assert.throws(() => buildLink(refs[0], cfg));
});
test("capítulos abreviados requieren ajuste", () => {
  const cfg = s();
  assert.equal(recognize("Sal 23", cfg).length, 0);
  cfg.abbreviatedChapters = true;
  assert.equal(recognize("Sal 23", cfg)[0].chapter, 23);
  assert.equal(recognize("she is 2 cool", cfg).length, 0);
});
test("normaliza configuración antigua o corrupta", () => {
  assert.deepEqual(normalizeSettings(null), s());
  assert.deepEqual(
    normalizeSettings({ languages: ["fr", "es"], automatic: "no" }).languages,
    ["es"],
  );
});
test("tabla de destinos cubre exactamente los 66 libros", () => {
  assert.deepEqual(Object.keys(LOGOS_BOOKS), osis);
  assert.equal(new Set(Object.values(LOGOS_BOOKS)).size, 66);
});
test("recurso directo opcional y Biblia preferida siempre directa", () => {
  const cfg = s();
  cfg.spanish.choice = "esv";
  cfg.directResources = true;
  const r = recognize("Juan 3:16", cfg)[0];
  assert.equal(buildLink(r, cfg), "logosres:esv;ref=BibleESV.Jn3.16");
  cfg.spanish.choice = "preferred";
  assert.equal(buildLink(r, cfg), "logosref:Bible.Jn3.16");
});
