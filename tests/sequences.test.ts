import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState, Transaction } from "@codemirror/state";
import { history, undo } from "@codemirror/commands";
import { DEFAULT_SETTINGS } from "../src/settings";
import { recognize } from "../src/recognizer";
import { replacements, applyReplacements } from "../src/converter";
import { automaticConversion } from "../src/editor";
const cfg = () => structuredClone(DEFAULT_SETTINGS);
const raw = "2 Reyes 24:10-16; 25:8-12";
const expected =
  "[2 Reyes 24:10-16](logosref:Bible.2Ki24.10-16); [25:8-12](logosref:Bible.2Ki25.8-12)";
test("ejemplo solicitado: dos enlaces, mismo libro y texto conservado", () => {
  const refs = recognize(raw, cfg());
  assert.equal(refs.length, 2);
  assert.equal(refs[1].book, "2Kgs");
  assert.equal(refs[1].text, "25:8-12");
  assert.equal(refs[1].chapter, 25);
  assert.equal(applyReplacements(raw, replacements(raw, cfg())), expected);
  assert.equal(replacements(expected, cfg()).length, 0);
});
for (const input of [
  "2 Reyes 24.10–16 ;\t25.8–12",
  "II Reyes 24:10-16;25:8-12",
  "2 Reyes 24:10-16; 25:8-12; 25:18-21",
  "Juan 3:16; 4:1-2",
])
  test("cadena " + input, () =>
    assert.equal(recognize(input, cfg()).length, input.split(";").length),
  );
for (const input of [
  "2 Reyes 24:10-16; 99:8-12",
  "2 Reyes 24:10-16; 25:8-99",
  "2 Reyes 24:10-16; 25:",
  "2 Reyes 24:10-16; 25:12-8",
  "2 Reyes 24:10-16; 25",
  "25:8-12",
])
  test("cadena inválida no se convierte parcialmente: " + input, () =>
    assert.equal(replacements(input, cfg()).length, 0),
  );
test("inglés y versión para todos los tramos", () => {
  const c = cfg();
  c.languages = ["en"];
  c.english.choice = "esv";
  const out = applyReplacements(
    "2 Kings 24:10-16; 25:8-12",
    replacements("2 Kings 24:10-16; 25:8-12", c),
  );
  assert.equal((out.match(/logosres\/esv\?ref=BibleESV.2Ki/g) || []).length, 2);
});
test("código y enlaces existentes no se alteran ni proporcionan contexto implícito", () => {
  for (const input of [
    "`" + raw + "`",
    "[" + raw + "](https://example.org)",
    "[2 Reyes 24:10-16](logosref:Bible.2Ki24.10-16); 25:8-12",
    "[[2 Reyes 24:10-16]]; 25:8-12",
  ])
    assert.equal(replacements(input, cfg()).length, 0);
});
test("auto espera después de ; y convierte la cadena entera al pulsar Enter", () => {
  let state = EditorState.create({
    doc: "",
    extensions: [history(), automaticConversion(cfg)],
  });
  for (const char of raw) {
    const pos = state.doc.length;
    state = state.update({
      changes: { from: pos, insert: char },
      selection: { anchor: pos + char.length },
      annotations: Transaction.userEvent.of("input.type"),
    }).state;
    assert.equal(state.doc.toString().includes("]("), false);
  }
  const length = state.doc.length;
  state = state.update({
    changes: { from: length, insert: "\n" },
    selection: { anchor: length + 1 },
    annotations: Transaction.userEvent.of("input"),
  }).state;
  assert.equal(state.doc.toString(), expected + "\n");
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
});
test("selección del segundo tramo usa contexto de la cadena, sin tocar el primero", () => {
  const from = raw.indexOf("25:");
  const cs = replacements(raw, cfg(), from, raw.length);
  assert.equal(cs.length, 1);
  assert.equal(
    applyReplacements(raw, cs),
    "2 Reyes 24:10-16; [25:8-12](logosref:Bible.2Ki25.8-12)",
  );
});
