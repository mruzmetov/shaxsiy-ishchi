"use client";

/**
 * Bitta katta, tabiiy ko'rinishdagi to'p-to'p (kumulus) bulut. Kelajakdagi narsalar
 * (orzu, maqsad, g'oya) shu bulutning o'rtasida turadi.
 *
 * Usul: yuzlab yumshoq "puff" nuqtalar (THREE.Points) maxsus shader bilan chiziladi:
 *  - har bir puff kodda yasalgan momiq tekstura (tashqi rasm yo'q)
 *  - rang balandlikka qarab: tepasi iliq oq (quyosh), tagi ko'kimtir-kulrang soya
 *  - har puff ichida ham yorug'-soya (chap-yuqoridan yorug'lik), sekin suzish harakati
 * Narsalar turgan joyda puff'lar pastga suriladi: maket bulutga botib, ustki qismi ko'rinib turadi.
 */
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, ShaderMaterial, type Points } from "three";

/** Kodda yasalgan momiq puff teksturasi: bir nechta yumshoq doiralar to'plami */
function makePuffTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const blob = (x: number, y: number, r: number, a: number) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(255,255,255,${a})`);
    grad.addColorStop(0.55, `rgba(255,255,255,${a * 0.55})`);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  blob(64, 64, 58, 0.95);
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * 30;
    blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.8, 14 + rnd() * 20, 0.45 + rnd() * 0.35);
  }
  const tex = new CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  uniform float uGrow;
  varying float vY;
  varying float vSeed;
  varying float vFade;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.25 + aSeed * 6.0) * 0.12;
    p.y += sin(uTime * 0.35 + aSeed * 9.0) * 0.08;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vY = world.y;
    vSeed = aSeed;
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    // Kamera juda yaqin kelganda ulkan puff'lar ekranni to'ldirib sekinlatmasin: yumshoq so'nadi
    float s = aSize * uGrow * uScale / -mv.z;
    vFade = 1.0 - smoothstep(260.0, 480.0, s);
    gl_PointSize = vFade > 0.0 ? min(s, 480.0) : 0.0;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uBase;
  uniform float uTop;
  uniform float uOpacity;
  varying float vY;
  varying float vSeed;
  varying float vFade;
  void main() {
    vec2 uv = gl_PointCoord;
    // Har bir puffni tasodifiy burchakka buramiz: takrorlanish sezilmasin
    float a = vSeed * 6.2831;
    vec2 c = uv - 0.5;
    uv = vec2(c.x * cos(a) - c.y * sin(a), c.x * sin(a) + c.y * cos(a)) + 0.5;
    float alpha = texture2D(uTex, uv).a;
    if (alpha < 0.02) discard;
    // Balandlik bo'yicha rang: tagi ko'kimtir soya, tepasi iliq oq
    float h = clamp((vY - uBase) / max(0.001, uTop - uBase), 0.0, 1.0);
    vec3 shadow = vec3(0.70, 0.75, 0.84);
    vec3 mid = vec3(0.95, 0.96, 0.98);
    vec3 sun = vec3(1.0, 0.99, 0.965);
    vec3 col = h < 0.3 ? mix(shadow, mid, h / 0.3) : mix(mid, sun, (h - 0.3) / 0.7);
    // Puff ichidagi hajm: chap-yuqori yorug', o'ng-past soyaroq
    float lit = 0.88 + 0.22 * (1.0 - gl_PointCoord.y) - 0.08 * gl_PointCoord.x;
    gl_FragColor = vec4(col * lit, alpha * uOpacity * vFade);
  }
`;

type V3 = [number, number, number];

/** Puff nuqtalari va material: toza funksiya (render tashqarisida) */
function buildCloud(items: V3[], base: number, top: number) {
  // Bulut chegarasi: kelajak narsalari atrofida ellipsoid
  const xs = items.map((p) => p[0] - p[2]); // izometrik "o'ng" o'qi bo'ylab
  const minR = Math.min(...xs) / Math.SQRT2 - 2.6;
  const maxR = Math.max(...xs) / Math.SQRT2 + 2.6;
  const zs = items.map((p) => p[0] + p[2]);
  const minD = Math.min(...zs) / Math.SQRT2 - 2.4;
  const maxD = Math.max(...zs) / Math.SQRT2 + 2.4;
  const span = maxR - minR;
  const count = Math.round(Math.min(900, 180 + span * 42));
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pos: number[] = [];
  const sizes: number[] = [];
  const seeds: number[] = [];
  const height = top - base;
  for (let i = 0; i < count; i++) {
    const u = rnd() * 2 - 1;
    const v = rnd() * 2 - 1;
    if (u * u + v * v * 0.9 > 1) {
      i--;
      continue;
    }
    // Kumulus: tagi tekisroq, o'rtasi baland "minoralar"
    const edge = 1 - (u * u * 0.75 + v * v * 0.5);
    const hump = 0.55 + 0.45 * Math.sin((u + 1) * 3.1 + rnd() * 0.6) ** 2;
    const h = Math.pow(rnd(), 1.15) * edge * hump;
    const r = minR + ((u + 1) / 2) * span;
    const d = minD + ((v + 1) / 2) * (maxD - minD);
    let x = (r + d) / Math.SQRT2;
    let z = (d - r) / Math.SQRT2;
    let y = base + h * height;
    // Narsa bulut o'rtasida: uning ustidagi va kamera tomonidagi (oldidagi) puff'lar pastga suriladi,
    // yon va orqadagilari qoladi. Shunda maket bulut ichida turadi, lekin ko'rinib turadi.
    for (const p of items) {
      const dx = x - p[0];
      const dz = z - p[2];
      const dist = Math.hypot(dx, dz);
      const front = (dx + dz) / Math.SQRT2; // kamera tomonga (izometrik chuqurlik)
      if (dist < 1.25 && y > p[1] - 0.7) {
        const k = (1.25 - dist) * 0.8;
        x += (dx / (dist || 1)) * k;
        z += (dz / (dist || 1)) * k;
      }
      // Oldidagi puff'lar maketning faqat pastki qismini yopadi
      if (front > -0.4 && front < 3.2 && Math.abs((dx - dz) / Math.SQRT2) < 1.3 && y > p[1] + 0.3) {
        y = p[1] + 0.3 - rnd() * 0.7;
      }
    }
    pos.push(x, y, z);
    sizes.push((1.6 + rnd() * 1.6) * (1.15 - h * 0.35));
    seeds.push(rnd());
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("aSize", new Float32BufferAttribute(sizes, 1));
  geo.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
  const mat = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTex: { value: makePuffTexture() },
      uTime: { value: 0 },
      uScale: { value: 1 },
      uGrow: { value: 0 }, // paydo bo'lishda 0 dan o'sadi
      uBase: { value: base - 0.4 },
      uTop: { value: top },
      uOpacity: { value: 0.92 },
    },
  });
  return { geometry: geo, material: mat };
}

export function CloudBank({ items, base, top, grow = 1 }: { items: V3[]; base: number; top: number; grow?: number }) {
  const ref = useRef<Points>(null);
  const { size, viewport } = useThree();

  const { geometry, material } = useMemo(() => buildCloud(items, base, top), [items, base, top]);

  useFrame(({ clock, camera }) => {
    const mat = ref.current?.material as ShaderMaterial | undefined;
    if (!mat) return;
    const u = mat.uniforms;
    u.uTime.value = clock.elapsedTime;
    // Nuqta o'lchami dunyo birligida: proyeksiya × ekran balandligi
    const proj = (camera as unknown as { projectionMatrix: { elements: number[] } }).projectionMatrix.elements[5];
    u.uScale.value = (proj * size.height * viewport.dpr) / 2;
    u.uGrow.value += (grow - u.uGrow.value) * 0.06;
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}
