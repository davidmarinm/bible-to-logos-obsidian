import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorState, Transaction, EditorSelection } from "@codemirror/state";
import {
  history,
  undo,
  redo,
  undoDepth,
  isolateHistory,
} from "@codemirror/commands";
import { automaticConversion } from "../src/editor";
import { convertEditor } from "../src/manual";
import { DEFAULT_SETTINGS } from "../src/settings";
import type { Editor } from "obsidian";
const cfg = () => structuredClone(DEFAULT_SETTINGS);
function create(text: string, settings = cfg(), cursor = text.length) {
  return EditorState.create({
    doc: text,
    selection: { anchor: cursor },
    extensions: [history(), automaticConversion(() => settings)],
  });
}
function type(state: EditorState, text: string, event = "input.type") {
  const at = state.selection.main.head;
  return state.update({
    changes: { from: at, insert: text },
    selection: { anchor: at + text.length },
    annotations: [Transaction.userEvent.of(event), isolateHistory.of("full")],
  }).state;
}
const link = "[Juan 3:16](logosref:Bible.Jn3.16)";
for (const delimiter of ["\n", ")", "!", "?", "。"])
  test(`auto con cierre ${JSON.stringify(delimiter)}`, () =>
    assert.equal(
      type(create("Juan 3:16"), delimiter).doc.toString(),
      link + delimiter,
    ));
test("no convierte al digitar números, separadores, espacio ni pegado", () => {
  let state = create("");
  for (const c of "Juan 3 : 16 – 4 : 2 ") state = type(state, c);
  assert.equal(state.doc.toString(), "Juan 3 : 16 – 4 : 2 ");
  assert.equal(
    type(create("Juan 3:16"), "\n", "input.paste").doc.toString(),
    "Juan 3:16\n",
  );
  assert.equal(
    type(create("Juan 3:16"), "\n", "input.type.compose").doc.toString(),
    "Juan 3:16\n",
  );
});
test("auto desactivado y reactivado sin reinstalar extensión", () => {
  const settings = cfg();
  settings.automatic = false;
  const state = create("Juan 3:16", settings);
  assert.equal(type(state, "!").doc.toString(), "Juan 3:16!");
  settings.automatic = true;
  assert.equal(type(state, "!").doc.toString(), link + "!");
});
test("auto no modifica una selección ni un cursor múltiple", () => {
  const state = create("Juan 3:16").update({
    selection: { anchor: 0, head: 9 },
  }).state;
  assert.equal(type(state, "!").doc.toString(), "Juan 3:16!");
  const multi = EditorState.create({
    doc: "Juan 3:16",
    selection: EditorSelection.create([
      EditorSelection.cursor(1),
      EditorSelection.cursor(9),
    ]),
    extensions: [
      EditorState.allowMultipleSelections.of(true),
      automaticConversion(cfg),
    ],
  });
  assert.equal(type(multi, "!").doc.toString().includes("]("), false);
});
test("solo la referencia inmediatamente terminada", () => {
  const state = type(create("Juan 3:16 y Génesis 1:1"), "!");
  assert.equal(
    state.doc.toString(),
    "Juan 3:16 y [Génesis 1:1](logosref:Bible.Ge1.1)!",
  );
});
test("auto conserva el cursor y no enlaza código ni enlaces", () => {
  const state = type(create("Juan 3:16"), "\n");
  assert.equal(state.selection.main.head, state.doc.length);
  for (const text of [
    "```\nJuan 3:16",
    "[[Juan 3:16",
    "[Juan 3:16](https://x)",
    "`Juan 3:16`",
  ])
    assert.equal(type(create(text), "!").doc.toString(), text + "!");
});
test("deshacer/rehacer real del motor CM6, sin reconversión", () => {
  let state = type(create("Juan 3:16"), "\n");
  assert.equal(undoDepth(state), 1);
  const target = {
    get state() {
      return state;
    },
    dispatch(tr: any) {
      state = tr.state;
    },
  };
  assert.equal(undo(target), true);
  assert.equal(state.doc.toString(), "Juan 3:16");
  assert.equal(redo(target), true);
  assert.equal(state.doc.toString(), link + "\n");
});
function mockEditor(state: EditorState) {
  const holder = { state, transactions: 0 };
  const offsetToPos = (offset: number) => {
    const line = holder.state.doc.lineAt(offset);
    return { line: line.number - 1, ch: offset - line.from };
  };
  const posToOffset = (p: { line: number; ch: number }) =>
    holder.state.doc.line(p.line + 1).from + p.ch;
  const editor = {
    getValue: () => holder.state.doc.toString(),
    getCursor: (which: string) =>
      offsetToPos(
        which === "from"
          ? holder.state.selection.main.from
          : holder.state.selection.main.to,
      ),
    offsetToPos,
    posToOffset,
    transaction: (tx: any) => {
      holder.transactions++;
      holder.state = holder.state.update({
        changes: tx.changes.map((c: any) => ({
          from: posToOffset(c.from),
          to: posToOffset(c.to),
          insert: c.text,
        })),
        annotations: isolateHistory.of("full"),
      }).state;
    },
  } as unknown as Editor;
  return { holder, editor };
}
test("comando de nota: una transacción, repetición y undo CM6", () => {
  const { holder, editor } = mockEditor(create("Juan 3:16 y Génesis 1:1"));
  assert.equal(convertEditor(editor, cfg(), false), 2);
  assert.equal(holder.transactions, 1);
  assert.equal(convertEditor(editor, cfg(), false), 0);
  assert.equal(holder.transactions, 1);
  const target = {
    get state() {
      return holder.state;
    },
    dispatch(tr: any) {
      holder.state = tr.state;
    },
  };
  assert.equal(undo(target), true);
  assert.equal(holder.state.doc.toString(), "Juan 3:16 y Génesis 1:1");
});
test("comando selección y contexto protegido", () => {
  const raw = "```\nJuan 3:16\n```\nJuan 3:16 y Génesis 1:1";
  let m = mockEditor(
    create(raw).update({ selection: { anchor: 4, head: 13 } }).state,
  );
  assert.equal(convertEditor(m.editor, cfg(), true), 0);
  m = mockEditor(
    create(raw).update({ selection: { anchor: 18, head: 27 } }).state,
  );
  assert.equal(convertEditor(m.editor, cfg(), true), 1);
  assert.equal(
    m.holder.state.doc.toString(),
    "```\nJuan 3:16\n```\n" + link + " y Génesis 1:1",
  );
});
