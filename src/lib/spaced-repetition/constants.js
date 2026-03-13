export const STORAGE_KEY = "sr_poc_projects_v7";
export const ACTIVE_KEY = "sr_poc_active_project_v7";
export const THEME_KEY = "sr_poc_theme_v1";
export const DAILY_LIMIT_KEY = "sr_poc_daily_limit_v1";
export const IMAGE_ASSET_STORAGE_KEY = "sr_poc_image_assets_v1";

export const DAILY_LIMIT = 50;
export const LEECH_THRESHOLD = 4;
export const DESIRED_RETENTION = 0.9;
export const DEFAULT_DIFFICULTY = 5;
export const DEFAULT_STABILITY = 0.4;
export const IMAGE_OCCLUSION_CARD_TYPE = "image_occlusion";
export const IMAGE_OCCLUSION_DEFAULT_MODE = "hide_one_show_all";
export const IMAGE_OCCLUSION_ACCEPTED_MIME_TYPES = ["image/png", "image/jpeg"];
export const IMAGE_OCCLUSION_MAX_DIMENSION = 1600;
export const IMAGE_OCCLUSION_MAX_ASSET_BYTES = 1_500_000;
export const IMAGE_OCCLUSION_CATEGORY_PALETTE = [
  {
    id: "coral",
    label: "Koralle",
    stroke: "#c85735",
    strongFill: "rgba(200,87,53,0.3)",
    softFill: "rgba(200,87,53,0.14)",
    tintFill: "rgba(200,87,53,0.08)",
    hintStroke: "rgba(200,87,53,0.55)",
    chipBg: "#fff1eb",
    chipText: "#8f3f29",
  },
  {
    id: "amber",
    label: "Amber",
    stroke: "#b67a07",
    strongFill: "rgba(182,122,7,0.3)",
    softFill: "rgba(182,122,7,0.14)",
    tintFill: "rgba(182,122,7,0.08)",
    hintStroke: "rgba(182,122,7,0.55)",
    chipBg: "#fff7e3",
    chipText: "#8a5d06",
  },
  {
    id: "emerald",
    label: "Smaragd",
    stroke: "#2f8f58",
    strongFill: "rgba(47,143,88,0.28)",
    softFill: "rgba(47,143,88,0.14)",
    tintFill: "rgba(47,143,88,0.08)",
    hintStroke: "rgba(47,143,88,0.55)",
    chipBg: "#ebfaf0",
    chipText: "#246943",
  },
  {
    id: "sky",
    label: "Himmel",
    stroke: "#2d77b3",
    strongFill: "rgba(45,119,179,0.3)",
    softFill: "rgba(45,119,179,0.14)",
    tintFill: "rgba(45,119,179,0.08)",
    hintStroke: "rgba(45,119,179,0.55)",
    chipBg: "#ebf5ff",
    chipText: "#285d89",
  },
  {
    id: "violet",
    label: "Violett",
    stroke: "#7c58c8",
    strongFill: "rgba(124,88,200,0.28)",
    softFill: "rgba(124,88,200,0.14)",
    tintFill: "rgba(124,88,200,0.08)",
    hintStroke: "rgba(124,88,200,0.55)",
    chipBg: "#f4efff",
    chipText: "#5b42a0",
  },
  {
    id: "rose",
    label: "Rose",
    stroke: "#c45274",
    strongFill: "rgba(196,82,116,0.28)",
    softFill: "rgba(196,82,116,0.14)",
    tintFill: "rgba(196,82,116,0.08)",
    hintStroke: "rgba(196,82,116,0.55)",
    chipBg: "#fff0f5",
    chipText: "#943954",
  },
];

export const FRONT_HEADERS = [
  "front",
  "vorderseite",
  "question",
  "prompt",
  "term",
  "begriff",
  "frage",
  "text",
  "sentence",
  "satz",
];

export const BACK_HEADERS = [
  "back",
  "rueckseite",
  "rückseite",
  "answer",
  "definition",
  "antwort",
  "erklärung",
  "extra",
  "back extra",
  "rückseite extra",
];

export const TAG_HEADERS = ["tags", "tag", "kategorie", "categories"];
export const DECK_HEADERS = ["deck", "project", "projekt"];
export const NOTES_HEADERS = ["notes", "hinweise", "notiz"];

export const SUPPORTED_HEADERS = new Set([
  ...FRONT_HEADERS,
  ...BACK_HEADERS,
  ...TAG_HEADERS,
  ...DECK_HEADERS,
  ...NOTES_HEADERS,
]);

export const CLOZE_PATTERN = /\{\{c\d+::[\s\S]+?\}\}/i;
export const CLOZE_TOKEN_PATTERN = /\{\{c(\d+)::([\s\S]+?)(?:::(.*?))?\}\}/gi;
