import type { WorldObject } from "./types";

/**
 * "Maydon" ko'rinishi: hozirgi hayot (pul, ko'nikma, ishlar, erishilganlar) yerdagi
 * zonalarda, kelajak (orzu, maqsad, g'oya, rejadagi loyiha) esa bulutlarda.
 */
export type GroundZone = "moliya" | "bilim" | "ishlar" | "yutuqlar";

export const GROUND_ZONES: { key: GroundZone; label: string; color: string; icon: string }[] = [
  { key: "moliya", label: "Moliya", color: "#16a34a", icon: "💰" },
  { key: "bilim", label: "Bilim", color: "#f59e0b", icon: "🎓" },
  { key: "ishlar", label: "Ishlar", color: "#2563eb", icon: "🛠️" },
  { key: "yutuqlar", label: "Erishilganlar", color: "#db2777", icon: "🏆" },
];

type V3 = [number, number, number];
export type FieldItem = WorldObject & { pos: V3; layer: "yer" | "bulut" };
export type FieldZone = { key: GroundZone; label: string; color: string; icon: string; x: number; z: number; w: number; d: number };

export const CELL = 3.4;
export const SKY_Y = 7.5;
const COLS = 3;
const GAP = 2.2;

/** Kelajakka tegishlimi: orzu, maqsad, g'oya (bajarilmagan) va rejadagi loyiha */
export function isFuture(o: WorldObject) {
  if (o.kind === "orzu" || o.kind === "maqsad") return !o.done;
  if (o.kind === "goya") return true;
  if (o.kind === "loyiha") return o.level === 1; // rejada
  return false;
}

function groundZone(o: WorldObject): GroundZone {
  if (o.kind === "bank" || o.kind === "bozor" || o.kind === "ishxona") return "moliya";
  if (o.kind === "konikma") return "bilim";
  if (o.kind === "loyiha") return "ishlar";
  return "yutuqlar";
}

export function fieldLayout(objects: WorldObject[]) {
  const sorted = [...objects].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const future = sorted.filter(isFuture);
  const present = sorted.filter((o) => !isFuture(o));

  // Yer: zonalar 2 ustunli to'rda, ixcham maydon hosil qiladi
  const groups = GROUND_ZONES.map((z) => ({ ...z, items: present.filter((o) => groundZone(o) === z.key) })).filter(
    (g) => g.items.length > 0,
  );
  const dims = groups.map((g) => {
    const cols = Math.min(COLS, g.items.length);
    return { cols, w: cols * CELL, d: Math.ceil(g.items.length / cols) * CELL };
  });
  const zones: FieldZone[] = [];
  const items: FieldItem[] = [];
  const colW = [0, 1].map((c) => Math.max(0, ...dims.filter((_, i) => i % 2 === c).map((d) => d.w)));
  const rowD: number[] = [];
  dims.forEach((d, i) => (rowD[Math.floor(i / 2)] = Math.max(rowD[Math.floor(i / 2)] ?? 0, d.d)));
  const totalW = colW[0] + (colW[1] ? GAP + colW[1] : 0);
  const totalD = rowD.reduce((a, b) => a + b, 0) + Math.max(0, rowD.length - 1) * GAP;
  groups.forEach((g, gi) => {
    const { cols, w, d } = dims[gi];
    const c = gi % 2;
    const r = Math.floor(gi / 2);
    const x0 = -totalW / 2 + (c === 1 ? colW[0] + GAP : 0) + (colW[c] - w) / 2;
    const z0 = -totalD / 2 + rowD.slice(0, r).reduce((a, b) => a + b + GAP, 0);
    zones.push({ key: g.key, label: g.label, color: g.color, icon: g.icon, x: x0 + w / 2, z: z0 + d / 2, w, d });
    g.items.forEach((o, i) => {
      items.push({
        ...o,
        layer: "yer",
        pos: [x0 + (i % cols) * CELL + CELL / 2, 0, z0 + Math.floor(i / cols) * CELL + CELL / 2],
      });
    });
  });

  // Bulutlar: yer maydonining tepasida, ekranda gorizontal qatorlar bo'lib (izometrik "o'ng" o'qi bo'ylab)
  const skyCols = Math.min(5, Math.max(1, Math.ceil(Math.sqrt(future.length * 2))));
  const skyCell = CELL * 1.45;
  const skyRows = Math.ceil(future.length / skyCols);
  const rx = Math.SQRT1_2;
  // Yer qancha katta bo'lsa, bulutlar shuncha baland: ular zonalarni to'smasin
  const skyY = SKY_Y + Math.max(totalW, totalD) * 0.35;
  future.forEach((o, i) => {
    const row = Math.floor(i / skyCols);
    const inRow = Math.min(skyCols, future.length - row * skyCols);
    const off = ((i % skyCols) - (inRow - 1) / 2) * skyCell + (row % 2) * 0.9;
    items.push({
      ...o,
      layer: "bulut",
      // Qatorlar orqaga (chuqurlik bo'ylab) va biroz yuqoriga: hammasi bitta bulut ichida
      pos: [off * rx - row * 3.6 * rx, skyY + row * 1.0, -off * rx - row * 3.6 * rx],
    });
  });
  const total = Math.max(totalW, totalD);

  const xs = items.map((i) => i.pos[0]);
  const extent = Math.max(12, total + 4, (skyCols - 1) * skyCell + 6, ...xs.map((x) => Math.abs(x) * 2 + 4));
  return { items, zones, extent, skyY, skyRows, hasSky: future.length > 0, hasGround: present.length > 0 };
}
