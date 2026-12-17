"use client";

/**
 * Binolar oddiy geometrik shakllardan (box, cylinder, cone) yig'ilgan, past poligonli
 * o'yin uslubi. Tashqi model yoki rasm ishlatilmaydi: yengil va mustaqil.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import type { BuildingKind } from "@/lib/world/types";
import { PRO_BUILDINGS } from "./pro-buildings";

type P = { level: number; done?: boolean };

function Box({
  s,
  p = [0, 0, 0],
  c,
  r,
}: {
  s: [number, number, number];
  p?: [number, number, number];
  c: string;
  r?: [number, number, number];
}) {
  return (
    <mesh position={[p[0], p[1] + s[1] / 2, p[2]]} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} flatShading />
    </mesh>
  );
}

function Cyl({
  rt,
  rb,
  h,
  p = [0, 0, 0],
  c,
  seg = 12,
  emissive,
}: {
  rt: number;
  rb: number;
  h: number;
  p?: [number, number, number];
  c: string;
  seg?: number;
  emissive?: string;
}) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow receiveShadow>
      <cylinderGeometry args={[rt, rb, h, seg]} />
      <meshStandardMaterial
        color={c}
        flatShading
        emissive={emissive ?? "#000"}
        emissiveIntensity={emissive ? 0.8 : 0}
      />
    </mesh>
  );
}

function Spin({ children, y, speed = 1.2 }: { children: React.ReactNode; y: number; speed?: number }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed;
  });
  return (
    <group ref={ref} position={[0, y, 0]}>
      {children}
    </group>
  );
}

function Bank({ level }: P) {
  const h = 0.7 + level * 0.25;
  const cols = [-0.6, -0.2, 0.2, 0.6];
  return (
    <group>
      <Box s={[2.2, 0.2, 2]} c="#d8d2c2" />
      <Box s={[1.7, h, 1.3]} p={[0, 0.2, -0.15]} c="#f4efe3" />
      {cols.map((x) => (
        <Cyl key={x} rt={0.09} rb={0.09} h={h} p={[x, 0.2, 0.62]} c="#ffffff" seg={8} />
      ))}
      <Box s={[1.9, 0.15, 1.6]} p={[0, 0.2 + h, 0]} c="#2f7d6d" />
      <mesh position={[0, 0.35 + h + 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.25, 0.6, 4]} />
        <meshStandardMaterial color="#2f7d6d" flatShading />
      </mesh>
      <Spin y={0.35 + h + 0.95}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 20]} />
          <meshStandardMaterial
            color="#f2c230"
            metalness={0.6}
            roughness={0.3}
            emissive="#7a5a00"
            emissiveIntensity={0.3}
          />
        </mesh>
      </Spin>
    </group>
  );
}

function Market({ level }: P) {
  const stalls = Math.min(3, Math.max(1, Math.ceil(level / 2) + (level > 1 ? 1 : 0)));
  const xs = stalls === 1 ? [0] : stalls === 2 ? [-0.5, 0.5] : [-0.7, 0, 0.7];
  const w = 2 / stalls - 0.1;
  return (
    <group>
      <Box s={[2.2, 0.12, 2]} c="#cdbfa4" />
      {xs.map((x, i) => (
        <group key={x} position={[x, 0.12, 0]}>
          <Box s={[w, 0.45, 0.7]} p={[0, 0, 0.3]} c="#a9744a" />
          {[-0.4, 0.4].map((z) => (
            <Box key={z} s={[0.06, 1.1, 0.06]} p={[w / 2 - 0.05, 0, z]} c="#7a5236" />
          ))}
          {[-0.4, 0.4].map((z) => (
            <Box key={-z} s={[0.06, 1.1, 0.06]} p={[-w / 2 + 0.05, 0, z]} c="#7a5236" />
          ))}
          {Array.from({ length: 4 }, (_, k) => (
            <Box
              key={k}
              s={[w / 4, 0.08, 1.1]}
              p={[-w / 2 + w / 8 + (k * w) / 4, 1.1, 0]}
              c={k % 2 === 0 ? (i % 2 ? "#3a86c8" : "#e05a47") : "#fbf6ec"}
              r={[0.18, 0, 0]}
            />
          ))}
          <Box s={[0.25, 0.2, 0.2]} p={[-0.15, 0.45, 0.3]} c="#e8b23a" />
          <Box s={[0.22, 0.18, 0.2]} p={[0.15, 0.45, 0.3]} c="#6bb24f" />
        </group>
      ))}
    </group>
  );
}

function Office({ level }: P) {
  const h = 1 + level * 0.55;
  const floors = Math.max(2, Math.round(h / 0.4));
  return (
    <group>
      <Box s={[2, 0.15, 2]} c="#c9ccd2" />
      <Box s={[1.3, h, 1.3]} p={[0, 0.15, 0]} c="#7fb2d9" />
      {Array.from({ length: floors }, (_, i) => (
        <Box key={i} s={[1.34, 0.05, 1.34]} p={[0, 0.15 + (i + 1) * (h / (floors + 1)), 0]} c="#e9f1f8" />
      ))}
      <Box s={[1.4, 0.12, 1.4]} p={[0, 0.15 + h, 0]} c="#3f6e93" />
      <Box s={[0.4, 0.3, 0.4]} p={[0.3, 0.27 + h, 0.2]} c="#9aa3ad" />
    </group>
  );
}

function Tower({ level, done }: P) {
  const segs = level + 1;
  const h = 0.55;
  const y = 0.15 + segs * h;
  const parts = Array.from({ length: segs }, (_, i) => {
    const r = 0.7 - i * (0.35 / segs);
    return (
      <Cyl key={i} rt={r - 0.04} rb={r} h={h} p={[0, 0.15 + i * h, 0]} c={i % 2 ? "#9d8fd6" : "#b5a9e6"} seg={8} />
    );
  });
  return (
    <group>
      <Cyl rt={0.95} rb={1} h={0.15} c="#cfc8e8" seg={8} />
      {parts}
      <mesh position={[0, y + 0.3, 0]} castShadow>
        <coneGeometry args={[0.45, 0.6, 8]} />
        <meshStandardMaterial color="#5b4bb0" flatShading />
      </mesh>
      <Box s={[0.04, 0.8, 0.04]} p={[0, y + 0.55, 0]} c="#555" />
      <Box s={[0.45, 0.28, 0.03]} p={[0.24, y + 1.05, 0]} c={done ? "#3fb56b" : "#f08a24"} />
    </group>
  );
}

function Castle({ done }: P) {
  const corners: [number, number][] = [
    [-0.75, -0.75],
    [0.75, -0.75],
    [-0.75, 0.75],
    [0.75, 0.75],
  ];
  return (
    <group>
      <Box s={[2.2, 0.15, 2.2]} c="#e6cfe0" />
      <Box s={[1.4, 1.1, 1.4]} p={[0, 0.15, 0]} c="#f5e1ee" />
      <Box s={[0.5, 0.6, 0.06]} p={[0, 0.15, 0.71]} c="#8d5a7a" />
      {corners.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Cyl rt={0.28} rb={0.3} h={1.5} p={[x, 0.15, z]} c="#efd3e6" seg={10} />
          <mesh position={[x, 1.65 + 0.3, z]} castShadow>
            <coneGeometry args={[0.36, 0.6, 10]} />
            <meshStandardMaterial color="#d0569b" flatShading />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.25 + 0.45, 0]} castShadow>
        <coneGeometry args={[0.8, 0.9, 4]} />
        <meshStandardMaterial color="#b84685" flatShading />
      </mesh>
      {done && (
        <Spin y={2.6}>
          <mesh castShadow>
            <octahedronGeometry args={[0.25]} />
            <meshStandardMaterial color="#ffd54a" emissive="#ffb300" emissiveIntensity={0.6} />
          </mesh>
        </Spin>
      )}
    </group>
  );
}

function Academy({ level }: P) {
  const y = 0.15 + level * 0.45;
  const floors = Array.from({ length: level }, (_, i) => {
    const s = 1.6 - i * 0.18;
    return <Box key={i} s={[s, 0.45, s * 0.85]} p={[0, 0.15 + i * 0.45, 0]} c={i % 2 ? "#f6c46a" : "#f9d68f"} />;
  });
  const top = 1.6 - (level - 1) * 0.18;
  return (
    <group>
      <Box s={[2, 0.15, 2]} c="#eadcc0" />
      {floors}
      <mesh position={[0, y + 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[top * 0.75, 0.6, 4]} />
        <meshStandardMaterial color="#c0662b" flatShading />
      </mesh>
      <Box s={[0.45, 0.06, 0.32]} p={[0, y + 0.62, 0]} c="#2e4a7d" />
    </group>
  );
}

function Lamp() {
  const bulb = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const m = bulb.current?.material as { emissiveIntensity: number } | undefined;
    if (m) m.emissiveIntensity = 0.9 + Math.sin(clock.elapsedTime * 2.5) * 0.3;
  });
  return (
    <group>
      <Cyl rt={0.7} rb={0.75} h={0.12} c="#e9dcc0" seg={10} />
      <Cyl rt={0.06} rb={0.09} h={1.6} p={[0, 0.12, 0]} c="#4a4f57" seg={8} />
      <mesh ref={bulb} position={[0, 1.95, 0]} castShadow>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#fff2a8" emissive="#ffd23f" emissiveIntensity={1} flatShading />
      </mesh>
      <Box s={[0.8, 0.08, 0.28]} p={[0.55, 0.32, 0.45]} c="#9a6b3f" r={[0, -0.5, 0]} />
    </group>
  );
}

function Workshop({ done }: P) {
  return (
    <group>
      <Box s={[2.2, 0.15, 2]} c="#c7d3df" />
      <Box s={[1.6, 0.9, 1.2]} p={[-0.1, 0.15, 0]} c={done ? "#9ccf9a" : "#d9dde3"} />
      {[-0.6, -0.1, 0.4].map((x) => (
        <Box key={x} s={[0.5, 0.06, 1.25]} p={[x, 1.1, 0]} c="#5d7891" r={[0, 0, -0.5]} />
      ))}
      <Box s={[0.5, 0.55, 0.05]} p={[-0.1, 0.15, 0.61]} c="#6b5a48" />
      {done ? (
        <Cyl rt={0.12} rb={0.14} h={0.8} p={[0.5, 1.05, -0.3]} c="#a35a4a" seg={8} />
      ) : (
        <group position={[0.85, 0.15, -0.6]}>
          <Box s={[0.1, 2.3, 0.1]} c="#f2b632" />
          <Box s={[1.6, 0.08, 0.08]} p={[-0.6, 2.25, 0]} c="#f2b632" />
          <Box s={[0.02, 0.7, 0.02]} p={[-1.2, 1.6, 0]} c="#333" />
          <Box s={[0.25, 0.2, 0.25]} p={[-1.2, 1.4, 0]} c="#c0663a" />
        </group>
      )}
    </group>
  );
}

export function Building({ kind, level, done }: { kind: BuildingKind; level: number; done?: boolean }) {
  const p = { level: Math.max(1, Math.min(5, level)), done };
  // Zamonaviy realistik variant bo'lsa, o'shani chizamiz
  const Pro = (
    PRO_BUILDINGS as Partial<Record<BuildingKind, (p: { level: number; done?: boolean }) => React.JSX.Element>>
  )[kind];
  if (Pro) return <Pro {...p} />;
  switch (kind) {
    case "bank":
      return <Bank {...p} />;
    case "bozor":
      return <Market {...p} />;
    case "ishxona":
      return <Office {...p} />;
    case "maqsad":
      return <Tower {...p} />;
    case "orzu":
      return <Castle {...p} />;
    case "konikma":
      return <Academy {...p} />;
    case "goya":
      return <Lamp />;
    case "loyiha":
      return <Workshop {...p} />;
  }
}

export function Tree({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      <Cyl rt={0.07} rb={0.09} h={0.35} c="#7b5534" seg={6} />
      <mesh position={[0, 0.75, 0]} castShadow>
        <coneGeometry args={[0.38, 0.85, 7]} />
        <meshStandardMaterial color="#4f9a55" flatShading />
      </mesh>
    </group>
  );
}
