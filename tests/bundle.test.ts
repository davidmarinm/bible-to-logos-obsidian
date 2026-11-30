import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
const require = createRequire(import.meta.url);
test("artefacto compilado carga y registra la API pública de Obsidian", async () => {
  class Plugin {
    commands: any[] = [];
    extensions: any[] = [];
    tabs: any[] = [];
    app = {};
    saved: any;
    async loadData() {
      return { languages: ["es", "en"], automatic: false };
    }
    async saveData(value: any) {
      this.saved = value;
    }
    registerEditorExtension(value: any) {
      this.extensions.push(value);
    }
    addCommand(value: any) {
      this.commands.push(value);
    }
    addSettingTab(value: any) {
      this.tabs.push(value);
    }
  }
  class PluginSettingTab {
    constructor(..._args: any[]) {}
  }
  const shim = {
    Plugin,
    PluginSettingTab,
    Notice: class {},
    Setting: class {},
  };
  const module = { exports: {} as any };
  const bundle = readFileSync(new URL("../main.js", import.meta.url), "utf8");
  const imports = new Set<string>();
  runInNewContext(bundle, {
    module,
    exports: module.exports,
    structuredClone,
    console,
    require: (id: string) => {
      imports.add(id);
      return id === "obsidian" ? shim : require(id);
    },
  });
  const plugin = new module.exports.default();
  await plugin.onload();
  assert.equal(plugin.extensions.length, 1);
  assert.equal(plugin.tabs.length, 1);
  assert.equal(plugin.commands.length, 2);
  assert.equal(plugin.commands[0].id, "convert-selection");
  assert.equal(plugin.commands[1].id, "convert-note");
  assert.equal(plugin.settings.automatic, false);
  assert.equal(plugin.settings.languages.join(","), "es,en");
  await plugin.saveSettings();
  assert.equal(plugin.saved, plugin.settings);
  assert.deepEqual([...imports].sort(), [
    "@codemirror/state",
    "@lezer/common",
    "obsidian",
  ]);
});
