import { Plugin, PluginSettingTab, Setting, Notice } from "obsidian";
import type { App, Editor } from "obsidian";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings";
import type { Settings, Language, Resource, ResourceChoice } from "./settings";
import { automaticConversion } from "./editor";
import { convertEditor } from "./manual";
import { resolveResource } from "./links";
export default class BibleToLogosPlugin extends Plugin {
  settings: Settings = structuredClone(DEFAULT_SETTINGS);
  async onload() {
    this.settings = normalizeSettings(await this.loadData());
    this.registerEditorExtension(automaticConversion(() => this.settings));
    this.addCommand({
      id: "convert-selection",
      name: "Convertir referencias de la selección",
      editorCallback: (editor) => this.convert(editor, true),
    });
    this.addCommand({
      id: "convert-note",
      name: "Convertir referencias de la nota actual",
      editorCallback: (editor) => this.convert(editor, false),
    });
    this.addSettingTab(new BibleSettingsTab(this.app, this));
  }
  convert(editor: Editor, selection: boolean) {
    try {
      const count = convertEditor(editor, this.settings, selection);
      new Notice(
        count
          ? `${count} referencia(s) enlazada(s).`
          : "No se encontraron referencias completas para convertir.",
      );
    } catch (error) {
      new Notice(error instanceof Error ? error.message : String(error));
    }
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
}
class BibleSettingsTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: BibleToLogosPlugin,
  ) {
    super(app, plugin);
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Referencias bíblicas a Logos" });
    new Setting(containerEl)
      .setName("Conversión automática")
      .setDesc(
        "Convierte al pulsar Enter o escribir ! ? ) 。. Los espacios, las comas, el punto y coma y las pausas no convierten. Pegar texto tampoco convierte: usa un comando.",
      )
      .addToggle((t) =>
        t.setValue(this.plugin.settings.automatic).onChange(async (v) => {
          this.plugin.settings.automatic = v;
          await this.plugin.saveSettings();
        }),
      );
    for (const [language, label] of [
      ["es", "Español"],
      ["en", "Inglés"],
    ] as const)
      new Setting(containerEl)
        .setName(`Reconocer ${label.toLowerCase()}`)
        .addToggle((t) =>
          t
            .setValue(this.plugin.settings.languages.includes(language))
            .onChange(async (v) => {
              this.plugin.settings.languages =
                this.plugin.settings.languages.filter((l) => l !== language);
              if (v) this.plugin.settings.languages.push(language);
              await this.plugin.saveSettings();
            }),
        );
    new Setting(containerEl)
      .setName("Idioma de abreviaciones compartidas")
      .setDesc(
        "Si ambos idiomas reconocen una referencia (p. ej., «Gen» o «Job»), esta opción elige la versión.",
      )
      .addDropdown((d) =>
        d
          .addOptions({ es: "Español", en: "Inglés" })
          .setValue(this.plugin.settings.sharedLanguage)
          .onChange(async (v) => {
            this.plugin.settings.sharedLanguage = v as Language;
            await this.plugin.saveSettings();
          }),
      );
    new Setting(containerEl)
      .setName("Permitir capítulos con libro abreviado")
      .setDesc(
        "Desactivado: «Salmos 23» sí; «Sal 23» no. «Jn 3:16» sí. Activarlo puede confundir palabras normales con libros.",
      )
      .addToggle((t) =>
        t
          .setValue(this.plugin.settings.abbreviatedChapters)
          .onChange(async (v) => {
            this.plugin.settings.abbreviatedChapters = v;
            await this.plugin.saveSettings();
          }),
      );
    new Setting(containerEl)
      .setName("Abrir recursos directamente en Logos")
      .setDesc(
        "Para versiones concretas, utiliza enlaces logosres: en lugar de ref.ly. Recomendado solo con Logos de escritorio instalado. La Biblia preferida siempre utiliza un enlace directo logosref:, porque el enlace web genérico redirige a Biblia.com.",
      )
      .addToggle((t) =>
        t.setValue(this.plugin.settings.directResources).onChange(async (v) => {
          this.plugin.settings.directResources = v;
          await this.plugin.saveSettings();
        }),
      );
    this.resourceSetting("spanish", "Versión para referencias en español");
    this.resourceSetting("english", "Versión para referencias en inglés");
    containerEl.createEl("p", {
      text: "La Biblia preferida se elige en Logos. Los recursos específicos requieren acceso en tu cuenta. ref.ly puede abrir primero una página web; la aplicación de destino depende del dispositivo y sus preferencias.",
    });
    containerEl.createEl("p", {
      text: "Para un recurso personalizado: en Logos, Compartir → Copiar enlace. De https://ref.ly/logosres/esv?ref=BibleESV.Jn3.16 copia «esv» y «BibleESV». La validación de esta versión usa la numeración protestante estándar; mapas distintos pueden variar.",
    });
  }
  resourceSetting(key: "spanish" | "english", label: string) {
    const r = this.plugin.settings[key];
    const choices: Record<string, string> = {
      preferred: "Biblia preferida en Logos",
      ...(key === "spanish"
        ? { rvr60: "Reina-Valera 1960 (RVR60)" }
        : { esv: "English Standard Version (ESV)" }),
      custom: "Recurso personalizado",
    };
    new Setting(this.containerEl).setName(label).addDropdown((d) =>
      d
        .addOptions(choices)
        .setValue(r.choice)
        .onChange(async (v) => {
          r.choice = v as ResourceChoice;
          await this.plugin.saveSettings();
          this.display();
        }),
    );
    if (r.choice === "custom") {
      new Setting(this.containerEl)
        .setName("Identificador del recurso")
        .setDesc("Solo el identificador de logosres, no la URL completa.")
        .addText((t) =>
          t
            .setPlaceholder("esv")
            .setValue(r.id)
            .onChange(async (v) => {
              r.id = v.trim();
              await this.plugin.saveSettings();
            }),
        );
      new Setting(this.containerEl)
        .setName("Mapa de versículos de Logos")
        .setDesc(
          "Copia el prefijo anterior al punto en ref=, por ejemplo Bible o BibleESV.",
        )
        .addText((t) =>
          t.setValue(r.verseMap).onChange(async (v) => {
            r.verseMap = v.trim();
            await this.plugin.saveSettings();
          }),
        );
      try {
        resolveResource(r);
      } catch {
        this.containerEl.createEl("p", {
          text: "Completa un identificador y un mapa válidos. La conversión quedará pendiente mientras no sean válidos.",
          cls: "mod-warning",
        });
      }
    }
  }
}
