import type { ModelKey3D } from "./models";

/** Olam (3D maydon) uchun umumiy turlar. Server ham, brauzer ham ishlatadi. */

export type BuildingKind =
  | "bank"
  | "bozor"
  | "ishxona"
  | "maqsad"
  | "orzu"
  | "konikma"
  | "goya"
  | "loyiha";

export type District = "moliya" | "maqsadlar" | "bilim" | "ishlar";

export const DISTRICTS: { key: District; label: string; color: string }[] = [
  { key: "moliya", label: "Moliya", color: "#cfe8c4" },
  { key: "maqsadlar", label: "Maqsadlar", color: "#d9d4f0" },
  { key: "bilim", label: "Bilim va g'oyalar", color: "#f3e3bd" },
  { key: "ishlar", label: "Ishlar", color: "#cfe0ee" },
];

export const KIND_DISTRICT: Record<BuildingKind, District> = {
  bank: "moliya",
  bozor: "moliya",
  ishxona: "moliya",
  maqsad: "maqsadlar",
  orzu: "maqsadlar",
  konikma: "bilim",
  goya: "bilim",
  loyiha: "ishlar",
};

export const KIND_LABEL: Record<BuildingKind, string> = {
  bank: "Bank (omonat)",
  bozor: "Bozor (xarajat)",
  ishxona: "Ishxona (daromad)",
  maqsad: "Maqsad",
  orzu: "Orzu",
  konikma: "Akademiya (ko'nikma)",
  goya: "G'oya chirog'i",
  loyiha: "Ustaxona (loyiha)",
};

export type WorldObject = {
  key: string;
  kind: BuildingKind;
  title: string;
  subtitle?: string;
  /** 1..5: binoning kattaligi/qavatlari */
  level: number;
  done?: boolean;
  details: { label: string; value: string }[];
  /** Bog'langan obyektlar kalitlari (bilim grafi chiziqlari) */
  links: string[];
  href?: string;
  createdAt: string;
  /** 3D maket (telefon, mashina...). Bo'lmasa tur binosi ko'rsatiladi. */
  model?: ModelKey3D;
};

/** Sahna ko'rinishidagi sohalar (orollar) */
export type Zone = "orzular" | "maqsadlar" | "moliya" | "bilim" | "ishlar";

export const KIND_ZONE: Record<BuildingKind, Zone> = {
  orzu: "orzular",
  maqsad: "maqsadlar",
  bank: "moliya",
  bozor: "moliya",
  ishxona: "moliya",
  konikma: "bilim",
  goya: "bilim",
  loyiha: "ishlar",
};

export const ZONES: { key: Zone; label: string }[] = [
  { key: "orzular", label: "Orzular" },
  { key: "maqsadlar", label: "Maqsadlar" },
  { key: "moliya", label: "Moliya" },
  { key: "bilim", label: "Bilim va g'oyalar" },
  { key: "ishlar", label: "Ishlar" },
];

/** Gap qaysi sohaga tegishli: "Mening orzularim..." → bulutli orzular oroli ochiladi */
export function zoneHint(text: string): Zone | undefined {
  const t = text.toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");
  if (/orzu/.test(t)) return "orzular";
  if (/maqsad|reja/.test(t)) return "maqsadlar";
  if (/pul|moliya|omonat|xarajat|daromad|maosh|so'm/.test(t)) return "moliya";
  if (/ko'nikma|bilim|o'rgan|g'oya/.test(t)) return "bilim";
  if (/loyiha|ish(lar|im)/.test(t)) return "ishlar";
  return undefined;
}

export const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "boshqa";

export const bankKey = (bank: string) => `bank:${slug(bank)}`;
export const flowKey = (kind: "daromad" | "xarajat", category?: string | null) =>
  `${kind === "xarajat" ? "bozor" : "ishxona"}:${slug(category || "boshqa")}`;
