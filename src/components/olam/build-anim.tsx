"use client";

/**
 * Qurilish animatsiyalari ("motion"):
 *  - yer: chizma (blueprint) to'rtburchagi → havoza (iskala) → bino pastdan yuqoriga "bosib chiqariladi"
 *    (clipping plane + yorug' kesim halqasi), atrofda chang → oxirida cho'zilib-siqilib (squash & stretch) o'tiradi.
 *  - bulut: yerdan bulutga binafsha nur ko'tariladi, maket aylanib tushadi va bulutga yumshoq o'tiradi,
 *    atrofga uchqunlar sochiladi.
 * Hammasi kodda, tashqi asset yo'q. Animatsiya faqat yangi qurilgan narsada ishlaydi.
 */
import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { AdditiveBlending, Box3, DoubleSide, Mesh, Plane, Vector3, type Group, type Material } from "three";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
/** 0..1 oraliqni [a, b] qismiga moslash */
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
/** Yerga tushishdagi siqilish-cho'zilish: 1 atrofida so'nib boruvchi tebranish */
const squash = (t: number) => (t >= 1 ? 1 : 1 - Math.sin(t * Math.PI * 3) * 0.12 * (1 - t));

const GROUND_TIME = 2.3;
const SKY_TIME = 1.9;
const FOOT = 2.3; // bino osti o'lchami (plita 2.7)

type Mode = "yer" | "bulut";

export function BuildIn({ active, mode, children }: { active: boolean; mode: Mode; children: React.ReactNode }) {
  const total = mode === "yer" ? GROUND_TIME : SKY_TIME;
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const fx = useRef<Group>(null);
  const scan = useRef<Group>(null);
  const scaffold = useRef<Group>(null);
  const dust = useRef<Group>(null);
  const beam = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const t = useRef(active ? 0 : total);
  const planeRef = useRef(new Plane(new Vector3(0, -1, 0), 0));
  const dims = useRef({ base: 0, h: 2 });
  const clipped = useRef<{ mats: Material[]; inks: Mesh[] }>({ mats: [], inks: [] });

  // Boshlanishida: o'lchamni olamiz, materiallarga kesish tekisligini ulaymiz, konturlarni yashiramiz
  useLayoutEffect(() => {
    if (!active || !body.current) return;
    const plane = planeRef.current;
    t.current = 0;
    body.current.updateWorldMatrix(true, true);
    const box = new Box3().setFromObject(body.current);
    dims.current = { base: box.min.y, h: Math.max(0.8, box.max.y - box.min.y) };
    const mats: Material[] = [];
    const inks: Mesh[] = [];
    body.current.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      if (o.userData.ink) {
        inks.push(o);
        o.visible = false;
        return;
      }
      if (mode === "yer") {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: Material) => {
          m.clippingPlanes = [plane];
          mats.push(m);
        });
      }
    });
    clipped.current = { mats, inks };
    return () => {
      mats.forEach((m) => (m.clippingPlanes = null));
      inks.forEach((i) => (i.visible = true));
    };
  }, [active, mode]);

  useFrame((_, dt) => {
    if (!root.current || !body.current) return;
    const running = t.current < total;
    if (fx.current) fx.current.visible = running;
    if (!running) return;
    t.current = Math.min(total, t.current + dt);
    const k = t.current / total;
    const { base, h } = dims.current;

    if (mode === "yer") {
      // 1) chizma + havoza (0–0.25), 2) bosib chiqarish (0.15–0.8), 3) o'tirish (0.8–1)
      const rise = easeInOut(seg(k, 0.15, 0.8));
      planeRef.current.constant = base - 0.05 + rise * (h + 0.3);
      if (scan.current) {
        scan.current.position.y = rise * h;
        scan.current.visible = k > 0.12 && k < 0.82;
      }
      if (scaffold.current) {
        const up = easeOutCubic(seg(k, 0, 0.22));
        const out = 1 - seg(k, 0.78, 0.95);
        scaffold.current.scale.set(1, Math.max(0.001, up * ((h + 0.3) / 2.6)), 1);
        scaffold.current.children.forEach((c) => {
          const m = (c as Mesh).material as Material & { opacity: number };
          if (m) m.opacity = 0.9 * out;
        });
      }
      if (dust.current) {
        dust.current.children.forEach((c, i) => {
          const local = seg(k, 0.1 + (i % 3) * 0.05, 0.75 + (i % 3) * 0.05);
          const mesh = c as Mesh;
          const a = (i / dust.current!.children.length) * Math.PI * 2;
          const r = FOOT * 0.55 + local * 0.9;
          mesh.position.set(Math.cos(a) * r, 0.15 + local * 0.5, Math.sin(a) * r);
          mesh.scale.setScalar(0.15 + local * 0.35);
          ((mesh.material as Material & { opacity: number }).opacity = 0.55 * (1 - local));
        });
      }
      const settle = seg(k, 0.8, 1);
      const sq = k < 0.8 ? 1 : squash(settle);
      body.current.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (k >= 1) {
        body.current.scale.set(1, 1, 1);
        clipped.current.mats.forEach((m) => (m.clippingPlanes = null));
        clipped.current.inks.forEach((i) => (i.visible = true));
      }
    } else {
      // Bulut: nur ko'tariladi (0–0.35), maket aylanib tushadi (0.15–0.75), o'tiradi (0.75–1)
      const drop = easeOutCubic(seg(k, 0.15, 0.75));
      body.current.position.y = (1 - drop) * 3.2;
      body.current.rotation.y = (1 - drop) * Math.PI * 1.5;
      const grow = easeOutBack(seg(k, 0, 0.45));
      const settle = seg(k, 0.75, 1);
      const sq = k < 0.75 ? 1 : squash(settle);
      const s = Math.max(0.001, grow);
      body.current.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
      if (beam.current) {
        const b = seg(k, 0, 0.35);
        const fade = 1 - seg(k, 0.55, 0.95);
        // Nur yerdan (y=0) bulut ostigacha pastdan yuqoriga o'sadi
        const L = Math.max(1, base) * easeOutCubic(b);
        beam.current.scale.set(1, Math.max(0.001, L), 1);
        beam.current.position.y = -Math.max(1, base) + L / 2 - 0.4;
        (beam.current.material as Material & { opacity: number }).opacity = 0.32 * fade;
      }
      if (ring.current) {
        const r = seg(k, 0.7, 1);
        ring.current.scale.setScalar(0.4 + r * 2.2);
        (ring.current.material as Material & { opacity: number }).opacity = 0.6 * (1 - r) * (r > 0 ? 1 : 0);
      }
      if (k >= 1) {
        body.current.position.y = 0;
        body.current.rotation.y = 0;
        body.current.scale.set(1, 1, 1);
        clipped.current.inks.forEach((i) => (i.visible = true));
      }
    }
  });

  return (
    <group ref={root}>
      <group ref={body}>{children}</group>
      <group ref={fx} visible={active}>
        {mode === "yer" ? (
          <>
            {/* Chizma: ko'k to'rtburchak va yarim shaffof taglik */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
              <planeGeometry args={[FOOT, FOOT]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.18} depthWrite={false} />
            </mesh>
            {/* Kesim halqasi: bosib chiqarilayotgan balandlikda yorug' ramka */}
            <group ref={scan}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[FOOT * 0.6, FOOT * 0.71, 4, 1, Math.PI / 4]} />
                <meshBasicMaterial
                  color="#7dd3fc"
                  transparent
                  opacity={0.9}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
            {/* Havoza: 4 ustun va gorizontal to'sinlar */}
            <group ref={scaffold}>
              {[-1, 1].flatMap((sx) =>
                [-1, 1].map((sz) => (
                  <mesh key={`${sx}${sz}`} position={[(sx * FOOT) / 2, 1.3, (sz * FOOT) / 2]}>
                    <boxGeometry args={[0.06, 2.6, 0.06]} />
                    <meshStandardMaterial color="#f59e0b" transparent opacity={0.9} />
                  </mesh>
                )),
              )}
              {[0.7, 1.5, 2.3].flatMap((y) =>
                [0, 1].map((r) => (
                  <mesh key={`${y}-${r}`} position={[0, y, 0]} rotation={[0, (r * Math.PI) / 2, 0]}>
                    <boxGeometry args={[FOOT, 0.05, FOOT + 0.02]} />
                    <meshStandardMaterial color="#fbbf24" transparent opacity={0.9} wireframe />
                  </mesh>
                )),
              )}
            </group>
            {/* Chang bulutchalari */}
            <group ref={dust}>
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshBasicMaterial color="#d6cfbf" transparent opacity={0} depthWrite={false} />
                </mesh>
              ))}
            </group>
            <Sparkles count={16} scale={[3, 3.2, 3]} position={[0, 1.6, 0]} size={4} speed={0.6} color="#fde68a" />
          </>
        ) : (
          <>
            {/* Orzu nuri: yerdan bulutga ko'tariladigan binafsha ustun */}
            <mesh ref={beam}>
              <cylinderGeometry args={[0.35, 0.6, 1, 24, 1, true]} />
              <meshBasicMaterial
                color="#a78bfa"
                transparent
                opacity={0}
                blending={AdditiveBlending}
                side={DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
              <ringGeometry args={[0.9, 1.05, 48]} />
              <meshBasicMaterial color="#c4b5fd" transparent opacity={0} side={DoubleSide} depthWrite={false} />
            </mesh>
            <Sparkles count={22} scale={[3.4, 2.6, 3.4]} position={[0, 0.6, 0]} size={5} speed={0.8} color="#ddd6fe" />
          </>
        )}
      </group>
    </group>
  );
}

/** Sichqoncha ustida turganda narsa ozgina ko'tariladi */
export function HoverLift({ on, children }: { on: boolean; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const goal = on ? 0.14 : 0;
    ref.current.position.y += (goal - ref.current.position.y) * Math.min(1, dt * 10);
  });
  return <group ref={ref}>{children}</group>;
}

/** Bulutdagi maket sekin u yoq-bu yoqqa buriladi: "tirik" orzu */
export function Sway({ children, seed = 0 }: { children: React.ReactNode; seed?: number }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.6 + seed) * 0.22;
  });
  return <group ref={ref}>{children}</group>;
}
