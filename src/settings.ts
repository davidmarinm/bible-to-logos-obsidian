export type Language = "es" | "en";
export type ResourceChoice = "preferred" | "esv" | "rvr60" | "custom";
export interface Resource {
  choice: ResourceChoice;
  id: string;
  verseMap: string;
}
export interface Settings {
  automatic: boolean;
  directResources: boolean;
  languages: Language[];
  sharedLanguage: Language;
  abbreviatedChapters: boolean;
  spanish: Resource;
  english: Resource;
}
export const DEFAULT_SETTINGS: Settings = {
  automatic: true,
  directResources: false,
  languages: ["es"],
  sharedLanguage: "es",
  abbreviatedChapters: false,
  spanish: { choice: "preferred", id: "", verseMap: "Bible" },
  english: { choice: "preferred", id: "", verseMap: "Bible" },
};
export function normalizeSettings(value: unknown): Settings {
  const v = (
    value && typeof value === "object" ? value : {}
  ) as Partial<Settings>;
  const resource = (r: Resource | undefined): Resource => ({
    choice:
      r && ["preferred", "esv", "rvr60", "custom"].includes(r.choice)
        ? r.choice
        : "preferred",
    id: typeof r?.id === "string" ? r.id : "",
    verseMap: typeof r?.verseMap === "string" ? r.verseMap : "Bible",
  });
  return {
    automatic: typeof v.automatic === "boolean" ? v.automatic : true,
    directResources: v.directResources === true,
    languages: Array.isArray(v.languages)
      ? (["es", "en"] as Language[]).filter((l) => v.languages!.includes(l))
      : ["es"],
    sharedLanguage: v.sharedLanguage === "en" ? "en" : "es",
    abbreviatedChapters: v.abbreviatedChapters === true,
    spanish: resource(v.spanish),
    english: resource(v.english),
  };
}
