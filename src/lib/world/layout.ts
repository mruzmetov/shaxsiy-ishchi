import { DISTRICTS, KIND_DISTRICT, type District, type WorldObject } from "./types";

export const TILE = 3;
const COLS = 4;
const MIN_ROWS = 2;
const GAP = 1; // tumanlar orasidagi yo'l (tile)

export type Placed = WorldObject & { x: number; z: number };
export type DistrictRect = {
  key: District;
  label: string;
  color: string;
  x: number;
  z: number;
  w: number;
  d: number;
};

/**
 * Obyektlarni tumanlarga (2x2) joylaydi. Natija deterministik: bir xil
 * ma'lumot har doim bir xil shaharni beradi, yangi bino oxiriga qo'shiladi.
 */
export function layoutWorld(objects: WorldObject[]) {
  const groups = new Map<District, WorldObject[]>(DISTRICTS.map((d) => [d.key, []]));
  for (const o of objects) groups.get(KIND_DISTRICT[o.kind])!.push(o);
  for (const g of groups.values()) g.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const rows = (k: District) => Math.max(MIN_ROWS, Math.ceil(groups.get(k)!.length / COLS));
  const order: District[][] = [
    ["moliya", "maqsadlar"],
    ["bilim", "ishlar"],
  ];
  const w = COLS * TILE;
  const rowDepths = order.map((r) => Math.max(...r.map(rows)) * TILE);
  const totalW = 2 * w + GAP * TILE;
  const totalD = rowDepths[0] + rowDepths[1] + GAP * TILE;

  const placed: Placed[] = [];
  const empty: [number, number][] = [];
  const rects: DistrictRect[] = [];
  let z0 = -totalD / 2;
  order.forEach((row, ri) => {
    row.forEach((key, ci) => {
      const x0 = -totalW / 2 + ci * (w + GAP * TILE);
      const meta = DISTRICTS.find((d) => d.key === key)!;
      rects.push({ ...meta, x: x0 + w / 2, z: z0 + rowDepths[ri] / 2, w, d: rowDepths[ri] });
      const slot = (i: number): [number, number] => [
        x0 + (i % COLS) * TILE + TILE / 2,
        z0 + Math.floor(i / COLS) * TILE + TILE / 2,
      ];
      const items = groups.get(key)!;
      items.forEach((o, i) => {
        const [x, z] = slot(i);
        placed.push({ ...o, x, z });
      });
      const slots = (rowDepths[ri] / TILE) * COLS;
      for (let i = items.length; i < slots; i++) if (i % 2 === 0) empty.push(slot(i));
    });
    z0 += rowDepths[ri] + GAP * TILE;
  });
  return { placed, rects, empty, size: Math.max(totalW, totalD) };
}
