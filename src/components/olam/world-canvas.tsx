"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, MapControls, QuadraticBezierLine } from "@react-three/drei";
import { Vector3, type Group, type Mesh } from "three";
import { layoutWorld, TILE, type Placed } from "@/lib/world/layout";
import type { WorldObject } from "@/lib/world/types";
import { Building, Tree } from "./buildings";

export type WorldProps = {
  objects: WorldObject[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  fresh: string[];
  showLinks: boolean;
};

const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

/** Yangi qurilgan bino yerdan "o'sib" chiqadi, atrofida chang halqasi tarqaladi. */
function Rise({ fresh, children }: { fresh: boolean; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const t = useRef(fresh ? 0 : 1);
  useEffect(() => {
    if (fresh) t.current = 0;
  }, [fresh]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (t.current < 1) t.current = Math.min(1, t.current + dt / 1.1);
    const k = t.current >= 1 ? 1 : Math.max(0.001, easeOutBack(t.current));
    ref.current.scale.set(1, k, 1);
    if (ring.current) {
      const r = 0.5 + t.current * 2.2;
      ring.current.scale.set(r, r, r);
      (ring.current.material as { opacity: number }).opacity = (1 - t.current) * 0.6;
      ring.current.visible = t.current < 1;
    }
  });
  return (
    <>
      <group ref={ref}>{children}</group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} visible={fresh}>
        <ringGeometry args={[0.8, 1, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0} />
      </mesh>
    </>
  );
}

function Lot({
  o,
  selected,
  fresh,
  onSelect,
}: {
  o: Placed;
  selected: boolean;
  fresh: boolean;
  onSelect: (k: string) => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <group
      position={[o.x, 0, o.z]}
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
      {(selected || hover) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[1.25, 1.42, 40]} />
          <meshBasicMaterial color={selected ? "#10b981" : "#ffffff"} />
        </mesh>
      )}
      <Rise fresh={fresh}>
        <Building kind={o.kind} level={o.level} done={o.done} />
      </Rise>
      {/* Html doim o'rnatilgan, faqat ko'rinishi o'zgaradi (React root'ini qayta-qayta yaratmaslik uchun) */}
      <Html position={[0, 3.6, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div
          className={`whitespace-nowrap rounded-full bg-zinc-900/85 px-2.5 py-1 text-xs font-medium text-white shadow transition-opacity ${
            selected || hover || fresh ? "opacity-100" : "opacity-0"
          }`}
        >
          {o.title}
          {o.subtitle && <span className="ml-1 text-zinc-300">· {o.subtitle}</span>}
        </div>
      </Html>
    </group>
  );
}

/** Kamerani butun shaharga moslaydi va tanlangan binoga silliq suradi. */
function CameraRig({ size, focus }: { size: number; focus: [number, number] | null }) {
  const { size: view, controls } = useThree();
  const camera = useThree((st) => st.camera);
  const target = useRef(new Vector3());
  const moving = useRef(false);
  useEffect(() => {
    const zoom = Math.min(view.width, view.height) / (size * 1.25);
    // three.js kamerasi o'zgaruvchan obyekt; zoom'ni to'g'ridan-to'g'ri o'rnatamiz
    Object.assign(camera, { zoom: Math.max(8, Math.min(60, zoom)) });
    camera.updateProjectionMatrix();
  }, [camera, size, view.width, view.height]);
  useEffect(() => {
    if (!focus) return;
    target.current.set(focus[0], 0, focus[1]);
    moving.current = true;
  }, [focus]);
  useFrame(() => {
    const c = controls as unknown as { target: Vector3; update: () => void } | null;
    if (!moving.current || !c) return;
    const delta = target.current.clone().sub(c.target).multiplyScalar(0.12);
    c.target.add(delta);
    camera.position.add(delta);
    c.update();
    if (delta.length() < 0.005) moving.current = false;
  });
  return null;
}

function Scenery({ rects, empty }: { rects: ReturnType<typeof layoutWorld>["rects"]; empty: [number, number][] }) {
  return (
    <>
      {/* Bo'sh uchastkalarda daraxtlar: shahar o'sgan sari ular o'rniga binolar keladi */}
      {empty.map(([x, z], i) => (
        <group key={`t${i}`} position={[x + ((i % 3) - 1) * 0.5, 0, z + ((i % 2) - 0.5) * 0.6]}>
          <Tree s={0.8 + (i % 3) * 0.15} />
        </group>
      ))}
      {rects.map((r) => (
        <group key={r.key}>
          <mesh position={[r.x, -0.05, r.z]} receiveShadow>
            <boxGeometry args={[r.w - 0.2, 0.12, r.d - 0.2]} />
            <meshStandardMaterial color={r.color} />
          </mesh>
          <Html
            position={[r.x - r.w / 2 + 0.3, 0.1, r.z + r.d / 2 - 0.3]}
            zIndexRange={[5, 0]}
            style={{ pointerEvents: "none" }}
          >
            <span className="whitespace-nowrap rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-600 shadow-sm">
              {r.label}
            </span>
          </Html>
        </group>
      ))}
    </>
  );
}

function Island({ size }: { size: number }) {
  const s = size + TILE * 2;
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    const half = s / 2 - 0.8;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const edge = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      out.push([(Math.cos(a) / edge) * half, (Math.sin(a) / edge) * half, 0.7 + ((i * 37) % 5) / 10]);
    }
    return out;
  }, [s]);
  return (
    <group>
      <mesh position={[0, -0.6, 0]} receiveShadow>
        <boxGeometry args={[s, 1, s]} />
        <meshStandardMaterial color="#8a6a4a" />
      </mesh>
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[s, 0.06, s]} />
        <meshStandardMaterial color="#8fc27a" />
      </mesh>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[size + 0.4, 0.04, size + 0.4]} />
        <meshStandardMaterial color="#e7e1d3" />
      </mesh>
      {trees.map(([x, z, k], i) => (
        <group key={i} position={[x, -0.09, z]}>
          <Tree s={k} />
        </group>
      ))}
    </group>
  );
}

export default function WorldCanvas({ objects, selected, onSelect, fresh, showLinks }: WorldProps) {
  const { placed, rects, size, empty } = useMemo(() => layoutWorld(objects), [objects]);
  const byKey = useMemo(() => new Map(placed.map((p) => [p.key, p])), [placed]);
  const sel = selected ? byKey.get(selected) : undefined;
  const focus = useMemo<[number, number] | null>(() => (sel ? [sel.x, sel.z] : null), [sel]);
  const links = showLinks
    ? placed.flatMap((p) =>
        p.links
          .map((k) => byKey.get(k))
          .filter((t): t is Placed => Boolean(t))
          .map((t) => ({ from: p, to: t })),
      )
    : [];

  return (
    <Canvas
      shadows
      orthographic
      dpr={[1, 2]}
      camera={{ position: [40, 40, 40], zoom: 20, near: -500, far: 1000 }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#dbeaf5"]} />
      <hemisphereLight args={["#ffffff", "#9bb08a", 0.9]} />
      <directionalLight
        position={[25, 40, 15]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />
      <Island size={size} />
      <Scenery rects={rects} empty={empty} />
      {placed.map((o) => (
        <Lot key={o.key} o={o} selected={o.key === selected} fresh={fresh.includes(o.key)} onSelect={onSelect} />
      ))}
      {links.map(({ from, to }) => (
        <QuadraticBezierLine
          key={`${from.key}>${to.key}`}
          start={[from.x, 1.2, from.z]}
          end={[to.x, 2.5, to.z]}
          mid={[(from.x + to.x) / 2, 6, (from.z + to.z) / 2]}
          color="#7c3aed"
          lineWidth={2}
          dashed
          dashSize={0.4}
          gapSize={0.25}
        />
      ))}
      <MapControls
        makeDefault
        enableDamping
        minZoom={8}
        maxZoom={90}
        maxPolarAngle={Math.PI / 2.6}
        minPolarAngle={Math.PI / 6}
        screenSpacePanning={false}
      />
      <CameraRig size={size} focus={focus} />
    </Canvas>
  );
}
