/**
 * Zamonaviy PBR materiallar (bir marta yaratiladi, hamma maketlar bo'lishadi).
 * Muhit aksi (Environment + Lightformer) bilan birga ishlaydi: metall va shisha haqiqiydek yaltiraydi.
 * Shisha "transmission"siz: arzon, lekin aks va clearcoat bilan shishadek ko'rinadi.
 */
import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from "three";

const phys = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial(p);
const std = (p: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(p);

export const MAT = {
  // Metallar
  titanium: phys({ color: "#9b958d", metalness: 1, roughness: 0.3, clearcoat: 0.3 }),
  aluminium: phys({ color: "#d4d6da", metalness: 1, roughness: 0.28 }),
  darkMetal: phys({ color: "#2b2f36", metalness: 0.9, roughness: 0.35 }),
  chrome: phys({ color: "#f2f4f7", metalness: 1, roughness: 0.08 }),
  gold: phys({ color: "#e2b44c", metalness: 1, roughness: 0.22, clearcoat: 0.4 }),
  // Shisha va ekranlar
  glass: phys({
    color: "#5f87ad",
    metalness: 0.25,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
  }),
  glassLight: phys({ color: "#8fb3d6", metalness: 0.15, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.8 }),
  tinted: phys({ color: "#0c1118", metalness: 0.3, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.4 }),
  lens: phys({
    color: "#05070a",
    metalness: 0.5,
    roughness: 0.02,
    clearcoat: 1,
    iridescence: 0.6,
    iridescenceIOR: 1.6,
  }),
  // Bo'yoqlar
  paintRed: phys({ color: "#b3121d", metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }),
  paintWhite: phys({ color: "#f4f5f7", metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }),
  paintBlue: phys({ color: "#1d4ed8", metalness: 0.3, roughness: 0.35, clearcoat: 0.8 }),
  // Qurilish
  stucco: std({ color: "#f3f1ec", roughness: 0.92 }),
  concrete: std({ color: "#c9c5bd", roughness: 0.95 }),
  stone: std({ color: "#e8e2d6", roughness: 0.8 }),
  darkStone: std({ color: "#3a3d42", roughness: 0.7 }),
  wood: std({ color: "#b07a4a", roughness: 0.75 }),
  darkWood: std({ color: "#6b4a2e", roughness: 0.7 }),
  rubber: std({ color: "#141518", roughness: 0.9 }),
  plastic: std({ color: "#1f2227", roughness: 0.5 }),
  green: std({ color: "#4a8f4f", roughness: 0.85 }),
  greenLight: std({ color: "#7cbf6a", roughness: 0.85 }),
  water: phys({ color: "#4fb6d8", metalness: 0.1, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 }),
  fabric: std({ color: "#e4572e", roughness: 0.9, side: DoubleSide }),
  fabricWhite: std({ color: "#f8f5ee", roughness: 0.9, side: DoubleSide }),
  // Yorug'lik manbalari
  lightWarm: std({ color: "#fff4d6", emissive: new Color("#ffd27a"), emissiveIntensity: 2.2 }),
  lightWhite: std({ color: "#ffffff", emissive: new Color("#ffffff"), emissiveIntensity: 2 }),
  lightRed: std({ color: "#ff3b3b", emissive: new Color("#ff1f1f"), emissiveIntensity: 2.5 }),
  windowGlow: std({ color: "#ffe9b8", emissive: new Color("#ffcf73"), emissiveIntensity: 0.9 }),
};

/** Ekran uchun gradient "fon rasmi" (kodda chiziladi). Faqat brauzerda chaqiring. */
export function screenTexture(from: string, to: string, opts: { clock?: boolean; island?: boolean } = {}) {
  const w = 256;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, from);
  grad.addColorStop(1, to);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // Yumshoq yorug' dog'lar
  for (const [x, y, r, a] of [
    [60, 120, 160, 0.35],
    [210, 380, 190, 0.25],
  ] as const) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(255,255,255,${a})`);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  }
  if (opts.clock) {
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.font = "600 64px -apple-system, Segoe UI, sans-serif";
    g.textAlign = "center";
    g.fillText("9:41", w / 2, 150);
    g.font = "500 18px -apple-system, Segoe UI, sans-serif";
    g.fillText("Seshanba, 17 dekabr", w / 2, 92);
    // Dock
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.roundRect(22, h - 86, w - 44, 64, 22);
    g.fill();
    const icons = ["#34c759", "#0a84ff", "#ff9f0a", "#ff375f"];
    icons.forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(38 + i * 48, h - 76, 40, 40, 11);
      g.fill();
    });
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
