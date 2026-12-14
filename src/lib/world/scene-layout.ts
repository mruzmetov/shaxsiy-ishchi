import { KIND_ZONE, ZONES, type WorldObject, type Zone } from "./types";

type V3 = [number, number, number];

/** Orollarning fazodagi joyi: orzular osmonda baland, qolganlari atrofida. */
export const ZONE_ANCHOR: Record<Zone, V3> = {
  orzular: [0, 7, -8],
  maqsadlar: [-11, 2, -2],
  moliya: [11, 0, -2],
  bilim: [-7, -1, 9],
  ishlar: [7, -1, 9],
};

export type SceneItem = WorldObject & { pos: V3 };
export type Island = { zone: Zone; label: string; center: V3; radius: number; items: SceneItem[] };

/**
 * Sahnani hisoblaydi: har bir soha bitta orol, ichidagi narsalar halqalarga joylanadi.
 * Ochilgan (gap orqali chaqirilgan) soha bo'sh bo'lsa ham orol ko'rinadi.
 */
export function sceneLayout(objects: WorldObject[], opened: Zone[] = []): Island[] {
  return ZONES.flatMap(({ key, label }) => {
    const list = objects
      .filter((o) => KIND_ZONE[o.kind] === key)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (!list.length && !opened.includes(key)) return [];
    const center = ZONE_ANCHOR[key];
    // Halqalar: 6, 12, 18 ... joy (bitta bo'lsa markazda)
    const items: SceneItem[] = list.map((o, i) => {
      if (i === 0 && list.length === 1) return { ...o, pos: [center[0], center[1], center[2]] };
      let ring = 1;
      let start = 0;
      while (i >= start + ring * 6) {
        start += ring * 6;
        ring++;
      }
      const slots = ring * 6;
      const a = ((i - start) / slots) * Math.PI * 2 + ring * 0.4;
      const r = ring * 3;
      return { ...o, pos: [center[0] + Math.cos(a) * r, center[1], center[2] + Math.sin(a) * r] };
    });
    let rings = 0;
    for (let n = list.length, cap = 6; n > 0; n -= cap, cap += 6) rings++;
    const radius = Math.max(3.2, rings * 3 + 1.6);
    return [{ zone: key, label, center, radius, items }];
  });
}
