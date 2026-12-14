"use client";

/**
 * "Maydon": och fonli izometrik sahna. Hozirgi hayot yerdagi belgilangan zonalarda,
 * kelajak (orzu, maqsad, g'oya) bulutlarda. Har bir narsa konturli maket, ostida nomli
 * yorliq; bog'lanishlar strelkalar bilan.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Grid, Html, Line, OrbitControls, QuadraticBezierLine, RoundedBox } from "@react-three/drei";
import { BackSide, Mesh, Quaternion, ShaderMaterial, Vector3, type Group } from "three";
import { fieldLayout, type FieldItem, type FieldZone } from "@/lib/world/field-layout";
import { MODEL_ICON } from "@/lib/world/models";
import type { WorldObject } from "@/lib/world/types";
import { BuildIn, HoverLift, Sway } from "./build-anim";
import { Building } from "./buildings";
import { Maket } from "./models3d";
import { KIND_ICON } from "./tree";

export type FieldProps = {
  objects: WorldObject[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  fresh: string[];
  showLinks: boolean;
};

const INK = "#1f2329";

/** Qora kontur ("inverted hull"): har bir mesh ortidan normal bo'ylab kengaytirilgan qora nusxa */
const inkMaterial = new ShaderMaterial({
  side: BackSide,
  uniforms: { t: { value: 0.022 } },
  vertexShader: `uniform float t; void main(){ vec3 p = position + normal * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(0.17, 0.19, 0.23, 1.0); }`,
});

function Inked({ children }: { children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useLayoutEffect(() => {
    const meshes: Mesh[] = [];
    ref.current?.traverse((o) => {
      const m = o as Mesh;
      const mat = m.material as { transparent?: boolean } | undefined;
      if (m.isMesh && !m.userData.ink && !m.userData.noInk && !mat?.transparent) meshes.push(m);
    });
    const added = meshes.map((m) => {
      const ink = new Mesh(m.geometry, inkMaterial);
      ink.userData.ink = true;
      ink.raycast = () => {};
      m.add(ink);
      return ink;
    });
    return () => added.forEach((i) => i.removeFromParent());
  }, []);
  return <group ref={ref}>{children}</group>;
}

const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

function Pop({ active, children }: { active: boolean; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  const t = useRef(active ? 0 : 1);
  useEffect(() => {
    if (active) t.current = 0;
  }, [active]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (t.current < 1) t.current = Math.min(1, t.current + dt / 0.9);
    ref.current.scale.setScalar(t.current >= 1 ? 1 : Math.max(0.001, easeOutBack(t.current)));
  });
  return <group ref={ref}>{children}</group>;
}

/** compact — telefon: kichik ekranda yorliqlar ixcham, narsalar nomi faqat tanlanganda */
function Pill({
  icon,
  text,
  dark,
  tone,
  compact,
}: {
  icon: string;
  text: string;
  dark?: boolean;
  tone?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border font-mono backdrop-blur-sm transition-colors ${
        compact ? "max-w-32 gap-1 px-1.5 py-px text-[9px]" : "max-w-52 gap-1.5 px-2.5 py-[3px] text-[11px]"
      } ${
        dark
          ? "border-zinc-900 bg-zinc-900 font-semibold text-white shadow-[0_6px_16px_-6px_rgba(15,23,42,.55)]"
          : tone
            ? "font-bold tracking-wider"
            : "border-zinc-200 bg-white/95 font-medium text-zinc-800 shadow-[0_1px_2px_rgba(15,23,42,.06),0_6px_14px_-8px_rgba(15,23,42,.35)]"
      }`}
      style={
        tone && !dark
          ? { borderColor: `${tone}59`, color: tone, background: `color-mix(in srgb, ${tone} 9%, white)` }
          : undefined
      }
    >
      <span aria-hidden>{icon}</span>
      <span className="truncate">{text}</span>
    </span>
  );
}

/** Kvadrat chiziq (izometrik ko'rinishda romb) */
function SquareLine({
  w,
  d,
  y = 0.02,
  color,
  dashed,
}: {
  w: number;
  d: number;
  y?: number;
  color: string;
  dashed?: boolean;
}) {
  const pts: [number, number, number][] = [
    [-w / 2, y, -d / 2],
    [w / 2, y, -d / 2],
    [w / 2, y, d / 2],
    [-w / 2, y, d / 2],
    [-w / 2, y, -d / 2],
  ];
  return (
    <Line
      points={pts}
      color={color}
      lineWidth={1.3}
      dashed={dashed}
      dashSize={0.3}
      gapSize={0.22}
      transparent
      opacity={0.85}
    />
  );
}

function Zone({ z, compact }: { z: FieldZone; compact: boolean }) {
  return (
    <group position={[z.x, 0, z.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[z.w + 0.6, z.d + 0.6]} />
        <meshBasicMaterial color={z.color} transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <SquareLine w={z.w + 0.6} d={z.d + 0.6} color={z.color} dashed />
      <Html position={[-z.w / 2 - 0.3, 0.05, z.d / 2 + 0.3]} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
        <div className="-translate-x-[104%] -translate-y-1/2">
          <Pill icon={z.icon} text={z.label.toUpperCase()} tone={z.color} compact={compact} />
        </div>
      </Html>
    </group>
  );
}

function CloudBase() {
  // Bulut tagi: zich, momiq, kontursiz va soyasiz (yerga dog' tushirmasin). Maket shu tagga botib turadi.
  const puffs: [number, number, number, number][] = [
    [0, 0.05, 0, 1.0],
    [0.95, -0.1, 0.2, 0.72],
    [-0.95, -0.08, -0.1, 0.74],
    [0.3, -0.06, -0.95, 0.66],
    [-0.35, -0.1, 0.95, 0.64],
    [0.8, -0.18, -0.68, 0.55],
    [-0.8, -0.18, 0.68, 0.55],
  ];
  return (
    <group position={[0, -0.3, 0]} scale={[1.35, 0.6, 1.35]}>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} userData={{ noShadow: true }}>
          <sphereGeometry args={[r, 24, 16]} />
          <meshLambertMaterial color="#ffffff" emissive="#f5f7ff" emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Bulut "pardasi": maket atrofidagi yarim shaffof bo'laklar. Maket bulut ichida turgandek ko'rinadi,
 * lekin shaffoflik tufayli tanib olinadi. Bo'laklar sekin aylanib, nafas olgandek kattalashadi.
 */
const VEIL: [number, number, number, number][] = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 11) * Math.PI * 2;
  const r = 1.15 + (i % 3) * 0.12;
  return [Math.cos(a) * r, 0.2 + ((i * 37) % 5) * 0.12, Math.sin(a) * r, 0.62 + ((i * 53) % 4) * 0.08];
});
const WISPS: [number, number, number, number][] = [
  [0.45, 1.25, 0.2, 0.42],
  [-0.4, 1.35, -0.25, 0.36],
  [0.05, 1.5, 0.55, 0.3],
];

/** Yumshoq chetli bulut bo'lagi: markazi zich, chetiga qarab eriydi (qattiq shar chizig'i ko'rinmaydi) */
function softPuff(opacity: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { o: { value: opacity } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float o; varying vec3 vN; varying vec3 vV;
      void main(){ float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); float a = o * smoothstep(0.0, 0.75, f);
        vec3 c = mix(vec3(0.93, 0.94, 1.0), vec3(1.0), f); gl_FragColor = vec4(c, a); }`,
  });
}
const veilMaterial = softPuff(0.6);
const wispMaterial = softPuff(0.5);

function CloudVeil() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = t * 0.12;
    ref.current.children.forEach((c, i) => c.scale.setScalar(1 + Math.sin(t * 0.9 + i * 1.7) * 0.06));
  });
  return (
    <group ref={ref}>
      {[...VEIL, ...WISPS].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} userData={{ noShadow: true }} raycast={() => null}>
          <sphereGeometry args={[r, 20, 14]} />
          <primitive object={i < VEIL.length ? veilMaterial : wispMaterial} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

function Item({
  o,
  selected,
  fresh,
  onSelect,
  compact,
}: {
  o: FieldItem;
  selected: boolean;
  fresh: boolean;
  onSelect: (k: string) => void;
  compact: boolean;
}) {
  const [hover, setHover] = useState(false);
  const sky = o.layer === "bulut";
  const icon = o.model ? MODEL_ICON[o.model] : KIND_ICON[o.kind];
  const body = (
    <Inked>
      <group scale={sky ? 0.8 : 0.85}>
        {o.model ? <Maket model={o.model} /> : <Building kind={o.kind} level={o.level} done={o.done} />}
      </group>
    </Inked>
  );
  return (
    <group
      position={o.pos}
      userData={{ sky }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(o.key);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      {!sky && (
        <group>
          <RoundedBox
            args={[2.7, 0.16, 2.7]}
            radius={0.08}
            smoothness={3}
            position={[0, 0.08, 0]}
            receiveShadow
            userData={{ noShadow: true }}
          >
            <meshStandardMaterial color={selected || hover ? "#dcfce7" : "#fbfaf7"} roughness={0.95} />
          </RoundedBox>
          {(selected || hover) && <SquareLine w={2.9} d={2.9} y={0.03} color="#16a34a" />}
        </group>
      )}
      <HoverLift on={hover || selected}>
        {sky ? (
          <Float speed={1.4} rotationIntensity={0} floatIntensity={0.5} floatingRange={[-0.15, 0.15]}>
            <Pop active={fresh}>
              <Inked>
                <CloudBase />
              </Inked>
            </Pop>
            <BuildIn active={fresh} mode="bulut">
              <Sway seed={o.key.length}>{body}</Sway>
            </BuildIn>
            <Pop active={fresh}>
              <CloudVeil />
            </Pop>
          </Float>
        ) : (
          <group position={[0, 0.16, 0]}>
            <BuildIn active={fresh} mode="yer">
              {body}
            </BuildIn>
          </group>
        )}
      </HoverLift>
      {(!compact || selected || hover) && (
        <Html
          position={[0, sky ? -1.1 : 0.1, sky ? 0.9 : 1.5]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className={`transition-transform duration-200 ${selected || hover ? "scale-105" : ""}`}>
            <Pill icon={icon} text={o.title} dark={selected} compact={compact} />
          </div>
        </Html>
      )}
    </group>
  );
}

function Arrow({ from, to, dashed, color = INK }: { from: Vector3; to: Vector3; dashed?: boolean; color?: string }) {
  // Yumshoq egri strelka: o'rtasi biroz ko'tarilgan
  const dir = to.clone().sub(from).normalize();
  const a = from.clone().add(dir.clone().multiplyScalar(1.3));
  const b = to.clone().sub(dir.clone().multiplyScalar(1.5));
  const mid = a
    .clone()
    .add(b)
    .multiplyScalar(0.5)
    .add(new Vector3(0, a.distanceTo(b) * 0.18, 0));
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(mid).normalize());
  return (
    <group>
      <QuadraticBezierLine
        start={a}
        end={b}
        mid={mid}
        color={color}
        lineWidth={1.6}
        dashed={dashed}
        dashSize={0.3}
        gapSize={0.22}
        transparent
        opacity={0.9}
      />
      <mesh position={b} quaternion={q}>
        <coneGeometry args={[0.13, 0.36, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

/** Ortografik kamera: hammasini sig'diradi yoki tanlangan joyga silliq yaqinlashadi */
/** Kamerani maqsad nuqtaga va masofaga silliq olib boradi; foydalanuvchi aylantirgan burchak saqlanadi */
function CameraRig({ target, dist }: { target: [number, number, number]; dist: number }) {
  const { camera, controls } = useThree();
  const goal = useRef({ t: new Vector3(...target), d: dist });
  const moving = useRef(true);
  useEffect(() => {
    goal.current = { t: new Vector3(...target), d: dist };
    moving.current = true;
  }, [target, dist]);
  useFrame(() => {
    const c = controls as unknown as { target: Vector3; update: () => void } | null;
    if (!moving.current || !c) return;
    const dir = camera.position.clone().sub(c.target);
    const d = dir.length();
    c.target.lerp(goal.current.t, 0.08);
    const nd = d + (goal.current.d - d) * 0.08;
    camera.position.copy(c.target.clone().add(dir.normalize().multiplyScalar(nd)));
    c.update();
    if (c.target.distanceTo(goal.current.t) < 0.02 && Math.abs(nd - goal.current.d) < 0.05) moving.current = false;
  });
  return null;
}

/** Hamma maketlar soya tashlasin (kontur qobiqlaridan tashqari) */
function ShadowCasters({ deps }: { deps: unknown }) {
  const { scene } = useThree();
  useEffect(() => {
    const id = setTimeout(
      () =>
        scene.traverse((o) => {
          if (!(o instanceof Mesh) || o.material instanceof ShaderMaterial || o.userData.noShadow) return;
          // Bulutdagi narsalar yerga soya tashlamaydi: soya faqat yerdagilardan
          let p = o.parent;
          while (p && !p.userData.sky) p = p.parent;
          o.castShadow = !p;
        }),
      300,
    );
    return () => clearTimeout(id);
  }, [scene, deps]);
  return null;
}

const FOV = 32;

export default function FieldCanvas({ objects, selected, onSelect, fresh, showLinks }: FieldProps) {
  const { items, zones, skyY, skyRows, hasSky } = useMemo(() => fieldLayout(objects), [objects]);
  const byKey = useMemo(() => new Map(items.map((i) => [i.key, i])), [items]);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const compact = size.w < 640;
  const sel = selected ? byKey.get(selected) : undefined;
  const last = fresh.length ? byKey.get(fresh[fresh.length - 1]) : undefined;
  // Hammasini sig'dirish: nuqtalarni qamraydigan sfera va kamera masofasi (perspektiva)
  const fit = useMemo(() => {
    const pts = items.flatMap((i) => [
      new Vector3(i.pos[0], i.pos[1] - 0.8, i.pos[2]),
      new Vector3(i.pos[0], i.pos[1] + 2.2, i.pos[2]),
    ]);
    zones.forEach((z) =>
      [-1, 1].forEach((a) =>
        [-1, 1].forEach((b) => pts.push(new Vector3(z.x + (a * z.w) / 2, 0, z.z + (b * z.d) / 2))),
      ),
    );
    if (!pts.length) return { target: [0, 0, 0] as [number, number, number], dist: 30 };
    const min = pts.reduce((a, p) => a.min(p), pts[0].clone());
    const max = pts.reduce((a, p) => a.max(p), pts[0].clone());
    const c = min.clone().add(max).multiplyScalar(0.5);
    const r = Math.max(4, ...pts.map((p) => p.distanceTo(c))) + 1.5;
    const vHalf = ((FOV / 2) * Math.PI) / 180;
    const hHalf = Math.atan(Math.tan(vHalf) * (size.w / Math.max(1, size.h)));
    // Sfera konservativ, shuning uchun biroz yaqinroq turamiz
    const dist = (r / Math.sin(Math.min(vHalf, hHalf))) * 0.95;
    return { target: [c.x, c.y, c.z] as [number, number, number], dist: Math.max(14, dist) };
  }, [items, zones, size.w, size.h]);

  const view = useMemo<{ target: [number, number, number]; dist: number }>(() => {
    const focus = sel ?? (fresh.length === 1 ? last : undefined);
    if (focus)
      return {
        target: [focus.pos[0], focus.pos[1] + 0.8, focus.pos[2]],
        dist: Math.max(9, Math.min(16, fit.dist * 0.5)),
      };
    return fit;
  }, [sel, last, fresh.length, fit]);

  const links = showLinks
    ? items.flatMap((p) =>
        p.links
          .map((k) => byKey.get(k))
          .filter((t): t is FieldItem => Boolean(t))
          .map((t) => ({ from: p, to: t })),
      )
    : [];

  return (
    <Canvas
      shadows
      gl={{ alpha: true, antialias: true, localClippingEnabled: true }}
      dpr={[1, 2]}
      camera={{ position: [26, 22, 26], fov: FOV, near: 0.5, far: 600 }}
      onPointerMissed={() => onSelect(null)}
    >
      <SizeWatch onSize={setSize} />
      <hemisphereLight args={["#ffffff", "#e9e3d5", 1.05]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[14, 30, 10]}
        intensity={1.45}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-far={120}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow userData={{ noShadow: true }}>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial transparent opacity={0.1} />
      </mesh>
      <ShadowCasters deps={items} />
      <Grid
        position={[0, -0.01, 0]}
        args={[200, 200]}
        cellSize={1}
        cellThickness={0.6}
        cellColor="#e9e4d9"
        sectionSize={CELL_SECTION}
        sectionThickness={0.9}
        sectionColor="#ddd6c7"
        fadeDistance={95}
        fadeStrength={1.2}
        infiniteGrid
      />
      {zones.map((z) => (
        <Zone key={z.key} z={z} compact={compact} />
      ))}
      {hasSky && !compact && (
        <Html
          position={[0, skyY + 1.2 + skyRows * 3.2, 0]}
          center
          zIndexRange={[4, 0]}
          style={{ pointerEvents: "none" }}
        >
          <Pill icon="☁️" text="KELAJAK · ORZULAR" tone="#7c3aed" compact={compact} />
        </Html>
      )}
      {items.map((o) => (
        <Item
          key={o.key}
          o={o}
          selected={o.key === selected}
          fresh={fresh.includes(o.key)}
          onSelect={onSelect}
          compact={compact}
        />
      ))}
      {links.map(({ from, to }) => (
        <Arrow
          key={`${from.key}>${to.key}`}
          from={new Vector3(from.pos[0], from.pos[1] + 0.8, from.pos[2])}
          to={new Vector3(to.pos[0], to.pos[1] + 0.3, to.pos[2])}
          dashed={from.layer !== to.layer}
          color={from.layer !== to.layer ? "#7c3aed" : INK}
        />
      ))}
      <OrbitControls
        makeDefault
        enableDamping
        minDistance={5}
        maxDistance={140}
        maxPolarAngle={Math.PI / 2.15}
        screenSpacePanning
      />
      <CameraRig target={view.target} dist={view.dist} />
    </Canvas>
  );
}

const CELL_SECTION = 3.4;

function SizeWatch({ onSize }: { onSize: (s: { w: number; h: number }) => void }) {
  const { size } = useThree();
  useEffect(() => onSize({ w: size.width, h: size.height }), [size.width, size.height, onSize]);
  return null;
}
