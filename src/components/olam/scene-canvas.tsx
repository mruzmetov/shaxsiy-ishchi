"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Html, OrbitControls, QuadraticBezierLine, Sparkles, Stars } from "@react-three/drei";
import { BackSide, Vector3, type Group, type Mesh } from "three";
import { sceneLayout, type Island, type SceneItem } from "@/lib/world/scene-layout";
import type { WorldObject, Zone } from "@/lib/world/types";
import { Building } from "./buildings";
import { Maket } from "./models3d";

export type SceneProps = {
  objects: WorldObject[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  fresh: string[];
  showLinks: boolean;
  opened: Zone[];
  focusZone: Zone | null;
  /** Hozirgina paydo bo'lgan orollar (pastdan ko'tarilib chiqadi) */
  freshZones: Zone[];
};

const THEME: Record<Zone, { top: string; rock: string; accent: string }> = {
  orzular: { top: "#fde7f3", rock: "#e9d5ff", accent: "#c084fc" },
  maqsadlar: { top: "#9fd48a", rock: "#8a6a4a", accent: "#22c55e" },
  moliya: { top: "#f3e3a6", rock: "#a07c4a", accent: "#eab308" },
  bilim: { top: "#f9d9a8", rock: "#9a6b4a", accent: "#f97316" },
  ishlar: { top: "#c9dbe9", rock: "#6b7a8a", accent: "#3b82f6" },
};

const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

/** Paydo bo'lish: pastdan ko'tarilib, kattalashib chiqadi */
function Appear({ active, children, from = -1.5 }: { active: boolean; children: React.ReactNode; from?: number }) {
  const ref = useRef<Group>(null);
  const t = useRef(active ? 0 : 1);
  useEffect(() => {
    if (active) t.current = 0;
  }, [active]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (t.current < 1) t.current = Math.min(1, t.current + dt / 1.2);
    const k = t.current >= 1 ? 1 : Math.max(0.001, easeOutBack(t.current));
    ref.current.scale.setScalar(k);
    ref.current.position.y = (1 - Math.min(1, t.current * 1.4)) * from;
  });
  return <group ref={ref}>{children}</group>;
}

function Cloud({
  position,
  scale = 1,
  speed = 0.15,
}: {
  position: [number, number, number];
  scale?: number;
  speed?: number;
}) {
  const ref = useRef<Group>(null);
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1],
    [0.9, -0.15, 0.2, 0.75],
    [-0.9, -0.2, -0.1, 0.7],
    [0.35, 0.35, -0.2, 0.7],
    [-0.4, 0.25, 0.3, 0.6],
  ];
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.x = position[0] + Math.sin(clock.elapsedTime * speed + position[2]) * 1.2;
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 16, 12]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.35}
            roughness={1}
            transparent
            opacity={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}

function IslandBody({ island, fresh }: { island: Island; fresh: boolean }) {
  const th = THEME[island.zone];
  const r = island.radius;
  const dream = island.zone === "orzular";
  return (
    <group position={island.center}>
      <Appear active={fresh} from={-3}>
        <mesh position={[0, -0.25, 0]} receiveShadow>
          <cylinderGeometry args={[r, r * 0.96, 0.5, 48]} />
          <meshStandardMaterial color={th.top} roughness={0.9} />
        </mesh>
        {dream ? (
          // Orzular oroli bulutdan: pastida yumshoq bulut "tagligi"
          <>
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * r * 0.78, -0.55 - r * 0.22, Math.sin(a) * r * 0.78]}>
                  <sphereGeometry args={[r * 0.3, 16, 12]} />
                  <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} roughness={1} />
                </mesh>
              );
            })}
            <mesh position={[0, -0.6 - r * 0.55, 0]}>
              <sphereGeometry args={[r * 0.6, 20, 14]} />
              <meshStandardMaterial color="#fdf4ff" emissive="#ffffff" emissiveIntensity={0.25} roughness={1} />
            </mesh>
          </>
        ) : (
          <mesh position={[0, -0.5 - r * 0.45, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[r * 0.95, r * 0.9, 9]} />
            <meshStandardMaterial color={th.rock} flatShading roughness={1} />
          </mesh>
        )}
        {island.zone === "maqsadlar" && (
          <group position={[-r * 0.55, 0, -r * 0.55]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <coneGeometry args={[1.3, 2.2, 6]} />
              <meshStandardMaterial color="#7d8b7a" flatShading />
            </mesh>
            <mesh position={[0, 1.9, 0]}>
              <coneGeometry args={[0.48, 0.7, 6]} />
              <meshStandardMaterial color="#ffffff" flatShading />
            </mesh>
          </group>
        )}
      </Appear>
      <Html position={[0, -0.2, r + 0.2]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <span
          className="whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white shadow"
          style={{ background: th.accent }}
        >
          {island.label}
        </span>
      </Html>
      {dream && (
        <>
          <Sparkles
            count={40}
            scale={[r * 2.4, 4, r * 2.4]}
            position={[0, 2, 0]}
            size={4}
            speed={0.3}
            color="#f0abfc"
          />
          <Cloud position={[r + 4, 0.5, -2]} scale={1.3} />
          <Cloud position={[-r - 4, 1.5, 0]} scale={1.1} speed={0.12} />
          <Cloud position={[2, 3.5, -r - 4]} scale={1.6} speed={0.1} />
          <Cloud position={[-3, -3.5, r + 1]} scale={1.2} speed={0.18} />
        </>
      )}
    </group>
  );
}

function Item({
  o,
  selected,
  fresh,
  onSelect,
  dream,
}: {
  o: SceneItem;
  selected: boolean;
  fresh: boolean;
  onSelect: (k: string) => void;
  dream: boolean;
}) {
  const [hover, setHover] = useState(false);
  const body = o.model ? (
    <Maket model={o.model} />
  ) : (
    <group scale={0.8}>
      <Building kind={o.kind} level={o.level} done={o.done} />
    </group>
  );
  return (
    <group
      position={o.pos}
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
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.1, 0.08, 32]} />
        <meshStandardMaterial color={selected ? "#10b981" : hover ? "#ffffff" : "#f8fafc"} roughness={0.6} />
      </mesh>
      <Appear active={fresh}>
        {dream ? (
          <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.6} floatingRange={[0.15, 0.45]}>
            {body}
          </Float>
        ) : (
          body
        )}
      </Appear>
      <Html position={[0, 2.9, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div
          className={`max-w-48 truncate whitespace-nowrap rounded-full bg-zinc-900/85 px-2.5 py-1 text-xs font-medium text-white shadow transition-opacity ${
            selected || hover || fresh ? "opacity-100" : "opacity-0"
          }`}
        >
          {o.title}
        </div>
      </Html>
    </group>
  );
}

/** Osmon: yuqoridan pastga pastel gradient */
function SkyDome() {
  const ref = useRef<Mesh>(null);
  return (
    <mesh ref={ref} scale={200}>
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        uniforms={{}}
        vertexShader={`varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`varying vec3 vP; void main(){ float h = vP.y*0.5+0.5;
          vec3 top = vec3(0.38,0.47,0.92); vec3 mid = vec3(0.93,0.80,0.96); vec3 low = vec3(0.99,0.93,0.86);
          vec3 c = h > 0.5 ? mix(mid, top, (h-0.5)*2.0) : mix(low, mid, h*2.0);
          gl_FragColor = vec4(c,1.0); }`}
      />
    </mesh>
  );
}

/** Kamerani orolga (yoki hammasiga) silliq olib boradi, so'ng boshqaruvni foydalanuvchiga qaytaradi */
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
    const want = goal.current.t.clone().add(new Vector3(0.55, 0.5, 1).normalize().multiplyScalar(goal.current.d));
    c.target.lerp(goal.current.t, 0.06);
    camera.position.lerp(want, 0.06);
    c.update();
    if (camera.position.distanceTo(want) < 0.05 && c.target.distanceTo(goal.current.t) < 0.05) moving.current = false;
  });
  return null;
}

export default function SceneCanvas({
  objects,
  selected,
  onSelect,
  fresh,
  showLinks,
  opened,
  focusZone,
  freshZones,
}: SceneProps) {
  const islands = useMemo(() => sceneLayout(objects, opened), [objects, opened]);
  const items = useMemo(() => islands.flatMap((i) => i.items), [islands]);
  const byKey = useMemo(() => new Map(items.map((p) => [p.key, p])), [items]);
  const sel = selected ? byKey.get(selected) : undefined;

  const view = useMemo<{ target: [number, number, number]; dist: number }>(() => {
    if (sel) return { target: [sel.pos[0], sel.pos[1] + 0.8, sel.pos[2]], dist: 11 };
    const isl = focusZone && islands.find((i) => i.zone === focusZone);
    if (isl) return { target: isl.center, dist: isl.radius * 2.6 + 6 };
    if (!islands.length) return { target: [0, 2, 0], dist: 26 };
    const c = islands.reduce((a, i) => [a[0] + i.center[0], a[1] + i.center[1], a[2] + i.center[2]], [0, 0, 0]);
    const n = islands.length;
    const spread = Math.max(
      ...islands.map((i) => Math.hypot(i.center[0] - c[0] / n, i.center[2] - c[2] / n) + i.radius),
    );
    return { target: [c[0] / n, c[1] / n, c[2] / n], dist: Math.max(18, spread * 2.9) };
  }, [sel, focusZone, islands]);

  const links = showLinks
    ? items.flatMap((p) =>
        p.links
          .map((k) => byKey.get(k))
          .filter((t): t is SceneItem => Boolean(t))
          .map((t) => ({ from: p, to: t })),
      )
    : [];

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [14, 14, 26], fov: 45, near: 0.1, far: 500 }}
      onPointerMissed={() => onSelect(null)}
    >
      <SkyDome />
      <fog attach="fog" args={["#f3e6f5", 45, 120]} />
      <Stars radius={90} depth={30} count={1500} factor={3} saturation={0} fade speed={0.5} />
      <hemisphereLight args={["#ffffff", "#c4b5fd", 1.0]} />
      <directionalLight
        position={[20, 30, 15]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      {islands.map((isl) => (
        <IslandBody key={isl.zone} island={isl} fresh={freshZones.includes(isl.zone)} />
      ))}
      {islands.map((isl) =>
        isl.items.map((o) => (
          <Item
            key={o.key}
            o={o}
            selected={o.key === selected}
            fresh={fresh.includes(o.key)}
            onSelect={onSelect}
            dream={isl.zone === "orzular"}
          />
        )),
      )}
      {links.map(({ from, to }) => (
        <QuadraticBezierLine
          key={`${from.key}>${to.key}`}
          start={[from.pos[0], from.pos[1] + 1.5, from.pos[2]]}
          end={[to.pos[0], to.pos[1] + 1.5, to.pos[2]]}
          mid={[(from.pos[0] + to.pos[0]) / 2, Math.max(from.pos[1], to.pos[1]) + 6, (from.pos[2] + to.pos[2]) / 2]}
          color="#7c3aed"
          lineWidth={2}
          dashed
          dashSize={0.5}
          gapSize={0.3}
        />
      ))}
      <OrbitControls makeDefault enableDamping minDistance={4} maxDistance={80} maxPolarAngle={Math.PI / 1.9} />
      <CameraRig target={view.target} dist={view.dist} />
    </Canvas>
  );
}
