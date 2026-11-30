import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState, Transaction } from "@codemirror/state";
import { history, undo, redo } from "@codemirror/commands";
import { DEFAULT_SETTINGS } from "../src/settings";
import { recognize } from "../src/recognizer";
import { buildLink } from "../src/links";
import { replacements, applyReplacements } from "../src/converter";
import { automaticConversion } from "../src/editor";
const cfg = () => structuredClone(DEFAULT_SETTINGS);
const cases: Array<[string, string[]]> = [
  ["2 Reyes 24:10-16, 25:8-12", ["2Ki24.10-16", "2Ki25.8-12"]],
  ["2 Reyes 24:10-16,25:8-12", ["2Ki24.10-16", "2Ki25.8-12"]],
  ["Juan 3:16,17", ["Jn3.16", "Jn3.17"]],
  ["Juan 3:16, 18", ["Jn3.16", "Jn3.18"]],
  ["Juan 3:16,18-20", ["Jn3.16", "Jn3.18-20"]],
  ["2 Reyes 24:10-16; 25:8-12,14", ["2Ki24.10-16", "2Ki25.8-12", "2Ki25.14"]],
  ["Juan 3:16; 4:2,5-7; 5:1", ["Jn3.16", "Jn4.2", "Jn4.5-7", "Jn5.1"]],
  ["Apocalipsis 2:1-3:5,8", ["Re2.1-3.5", "Re3.8"]],
  ["Juan 3:16,18-4:2", ["Jn3.16", "Jn3.18-4.2"]],
  ["GÉNESIS 1.1,\t3–5", ["Ge1.1", "Ge1.3-5"]],
  ["Ge\u0301nesis 1:1, 3-5", ["Ge1.1", "Ge1.3-5"]],
];
for (const [raw, targets] of cases)
  test("comas: " + raw, () => {
    const refs = recognize(raw, cfg());
    assert.deepEqual(
      refs.map((r) => buildLink(r, cfg())),
      targets.map((t) => "logosref:Bible." + t),
    );
    const converted = applyReplacements(raw, replacements(raw, cfg()));
    assert.equal(converted.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"), raw);
    assert.equal(replacements(converted, cfg()).length, 0);
  });
for (const raw of [
  "Juan 3:16,999",
  "Juan 3:16,18-999",
  "Juan 3:16,18-17",
  "Juan 3:16,4:",
  "Juan 3:16,4:999",
  "Juan 3:16,,18",
  "Juan 3:16,;4:1",
  "Juan 3,16",
  "Juan 3:16;17",
  "Juan 3:16,18a",
  "Juan 3:16,18-",
  "2 Reyes 24:10-16,99:1",
])
  test("coma inválida: " + raw, () =>
    assert.equal(replacements(raw, cfg()).length, 0),
  );
test("coma entre referencias con libro explícito y coma de prosa", () => {
  assert.equal(replacements("Juan 3:16, Génesis 1:1", cfg()).length, 2);
  assert.equal(replacements("Juan 3:16, según el texto", cfg()).length, 1);
});
test("inglés y recurso se heredan con comas", () => {
  const s = cfg();
  s.languages = ["en"];
  s.english.choice = "esv";
  const refs = recognize("John 3:16,18-20,4:2", s);
  assert.deepEqual(
    refs.map((r) => buildLink(r, s)),
    ["Jn3.16", "Jn3.18-20", "Jn4.2"].map(
      (p) => "https://ref.ly/logosres/esv?ref=BibleESV." + p,
    ),
  );
});
test("enlaces, código y referencias sin contexto permanecen protegidos", () => {
  for (const raw of [
    "`Juan 3:16,18`",
    "[Juan 3:16,18](logosref:Bible.Jn3.16)",
    "[Juan 3:16](logosref:Bible.Jn3.16),18",
    "[[Juan 3:16]],18",
    ",18-20",
  ])
    assert.equal(replacements(raw, cfg()).length, 0, raw);
});
test("selección del verso abreviado conserva contexto y límites", () => {
  const raw = "Juan 3:16,18-20";
  const changes = replacements(raw, cfg(), raw.indexOf("18"), raw.length);
  assert.equal(
    applyReplacements(raw, changes),
    "Juan 3:16,[18-20](logosref:Bible.Jn3.18-20)",
  );
});
test("automático: espera con coma, convierte todos los tramos y admite undo/redo", () => {
  const raw = "2 Reyes 24:10-16, 25:8-12,14";
  let state = EditorState.create({
    doc: "",
    extensions: [history(), automaticConversion(cfg)],
  });
  for (const char of raw) {
    const pos = state.doc.length;
    state = state.update({
      changes: { from: pos, insert: char },
      selection: { anchor: pos + 1 },
      annotations: Transaction.userEvent.of("input.type"),
    }).state;
    assert.equal(state.doc.toString().includes("]("), false);
  }
  const at = state.doc.length;
  state = state.update({
    changes: { from: at, insert: "\n" },
    selection: { anchor: at + 1 },
    annotations: Transaction.userEvent.of("input"),
  }).state;
  const expected = applyReplacements(raw, replacements(raw, cfg())) + "\n";
  assert.equal(state.doc.toString(), expected);
  assert.equal(state.selection.main.head, state.doc.length);
  const target = {
    get state() {
      return state;
    },
    dispatch(tr: any) {
      state = tr.state;
    },
  };
  assert.equal(undo(target), true);
  assert.equal(state.doc.toString(), raw);
  assert.equal(redo(target), true);
  assert.equal(state.doc.toString(), expected);
});
