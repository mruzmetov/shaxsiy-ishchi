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
  maqsad: "Maqsad minorasi",
  orzu: "Orzu qasri",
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
};

export const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "boshqa";

export const bankKey = (bank: string) => `bank:${slug(bank)}`;
export const flowKey = (kind: "daromad" | "xarajat", category?: string | null) =>
  `${kind === "xarajat" ? "bozor" : "ishxona"}:${slug(category || "boshqa")}`;
