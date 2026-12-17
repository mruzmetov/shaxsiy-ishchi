"use client";

/**
 * Zamonaviy binolar (yerdagi "hozirgi hayot"): shisha, beton, yog'och, metall.
 * Daraja (level) oshgani sari bino balandlashadi. Footprint ~2.2 birlik.
 */
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import { MAT } from "./materials";

type P = { level: number; done?: boolean };
type V3 = [number, number, number];

function Box({ s, p, m, shadow = true }: { s: V3; p: V3; m: (typeof MAT)[keyof typeof MAT]; shadow?: boolean }) {
  return (
    <mesh position={p} castShadow={shadow} receiveShadow material={m}>
      <boxGeometry args={s} />
    </mesh>
  );
}

/** Shisha devor: shisha panel + vertikal metall qovurg'alar + qavat chiziqlari */
function CurtainWall({
  w,
  h,
  floors,
  fins = 6,
  z,
  x = 0,
  y0 = 0,
  rotY = 0,
  glow = false,
}: {
  w: number;
  h: number;
  floors: number;
  fins?: number;
  z: number;
  x?: number;
  y0?: number;
  rotY?: number;
  glow?: boolean;
}) {
  return (
    <group position={[x, y0, z]} rotation={[0, rotY, 0]}>
      <Box s={[w, h, 0.01]} p={[0, h / 2, 0]} m={MAT.glass} shadow={false} />
      {glow &&
        Array.from({ length: floors }, (_, i) => i)
          .filter((i) => i % 2 === 0)
          .map((i) => (
            <Box
              key={`g${i}`}
              s={[w * 0.35, (h / floors) * 0.6, 0.004]}
              p={[w * 0.18, (i + 0.5) * (h / floors), -0.006]}
              m={MAT.windowGlow}
              shadow={false}
            />
          ))}
      {Array.from({ length: fins + 1 }, (_, i) => (
        <Box
          key={`f${i}`}
          s={[0.025, h, 0.05]}
          p={[-w / 2 + (i * w) / fins, h / 2, 0.02]}
          m={MAT.darkMetal}
          shadow={false}
        />
      ))}
      {Array.from({ length: floors + 1 }, (_, i) => (
        <Box key={`s${i}`} s={[w, 0.03, 0.06]} p={[0, (i * h) / floors, 0.02]} m={MAT.stone} shadow={false} />
      ))}
    </group>
  );
}

/** To'rt tomoni shisha minora */
function GlassTower({
  w,
  d,
  h,
  floors,
  y0 = 0,
  glow,
}: {
  w: number;
  d: number;
  h: number;
  floors: number;
  y0?: number;
  glow?: boolean;
}) {
  return (
    <group position={[0, y0, 0]}>
      <Box s={[w - 0.04, h, d - 0.04]} p={[0, h / 2, 0]} m={MAT.concrete} />
      <CurtainWall w={w} h={h} floors={floors} z={d / 2} glow={glow} />
      <CurtainWall w={w} h={h} floors={floors} z={-d / 2} rotY={Math.PI} />
      <CurtainWall w={d} h={h} floors={floors} fins={4} z={0} x={w / 2} rotY={Math.PI / 2} glow={glow} />
      <CurtainWall w={d} h={h} floors={floors} fins={4} z={0} x={-w / 2} rotY={-Math.PI / 2} />
      <Box s={[w + 0.06, 0.06, d + 0.06]} p={[0, h + 0.03, 0]} m={MAT.stone} />
    </group>
  );
}

/* ---------------- Bank: tosh podium, ustunlar, shisha korpus ---------------- */
function ProBank({ level }: P) {
  const h = 0.9 + level * 0.28;
  const cols = [-0.66, -0.33, 0, 0.33, 0.66];
  return (
    <group>
      <RoundedBox
        args={[2.2, 0.16, 1.9]}
        radius={0.03}
        position={[0, 0.08, 0]}
        receiveShadow
        castShadow
        material={MAT.stone}
      />
      {[0, 1, 2].map((i) => (
        <Box key={i} s={[1.2, 0.04, 0.1]} p={[0, 0.18 + i * 0.04, 0.98 + (2 - i) * 0.09]} m={MAT.stone} />
      ))}
      <GlassTower w={1.6} d={1.2} h={h} floors={Math.max(2, level + 1)} y0={0.16} glow />
      {/* Old portik: ingichka oq ustunlar va soyabon */}
      {cols.map((x) => (
        <mesh key={x} position={[x, 0.16 + 0.42, 0.78]} castShadow material={MAT.paintWhite}>
          <cylinderGeometry args={[0.04, 0.04, 0.84, 16]} />
        </mesh>
      ))}
      <Box s={[1.75, 0.07, 0.42]} p={[0, 1.04, 0.72]} m={MAT.paintWhite} />
      {/* Logotip: oltin tanga */}
      <mesh position={[0, h + 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={MAT.gold}>
        <cylinderGeometry args={[0.2, 0.2, 0.05, 40]} />
      </mesh>
      <Box s={[0.04, 0.18, 0.04]} p={[0, h + 0.24, 0]} m={MAT.darkMetal} />
    </group>
  );
}

/* ---------------- Ishxona (daromad): shisha osmono'par ---------------- */
function ProOffice({ level }: P) {
  const h = 1.3 + level * 0.45;
  return (
    <group>
      <RoundedBox args={[1.8, 0.14, 1.8]} radius={0.03} position={[0, 0.07, 0]} receiveShadow material={MAT.concrete} />
      <GlassTower w={1.25} d={1.25} h={h} floors={Math.round(h / 0.22)} y0={0.14} glow />
      {/* Kirish soyaboni */}
      <Box s={[0.7, 0.04, 0.3]} p={[0, 0.48, 0.78]} m={MAT.darkMetal} />
      {/* Tomdagi uskunalar va antenna */}
      <Box s={[0.5, 0.16, 0.4]} p={[0.15, h + 0.26, -0.1]} m={MAT.concrete} />
      <mesh position={[-0.35, h + 0.45, 0.25]} material={MAT.aluminium}>
        <cylinderGeometry args={[0.012, 0.018, 0.55, 8]} />
      </mesh>
      <mesh position={[-0.35, h + 0.74, 0.25]} material={MAT.lightRed}>
        <sphereGeometry args={[0.03, 12, 8]} />
      </mesh>
    </group>
  );
}

/* ---------------- Bozor (xarajat): zamonaviy pavilyon ---------------- */
function ProMarket({ level }: P) {
  const stalls = Math.min(3, 1 + Math.floor(level / 2));
  const fruit = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#8ac926"];
  return (
    <group>
      <RoundedBox args={[2.1, 0.1, 1.7]} radius={0.03} position={[0, 0.05, 0]} receiveShadow material={MAT.stone} />
      {/* Yog'och reykali tom ingichka ustunlarda */}
      {[
        [-0.9, -0.65],
        [0.9, -0.65],
        [-0.9, 0.65],
        [0.9, 0.65],
      ].map(([x, z], i) => (
        <Box key={i} s={[0.05, 1.0, 0.05]} p={[x, 0.6, z]} m={MAT.darkMetal} />
      ))}
      <Box s={[2.05, 0.05, 1.6]} p={[0, 1.12, 0]} m={MAT.darkMetal} />
      {Array.from({ length: 16 }, (_, i) => (
        <Box key={i} s={[0.06, 0.06, 1.62]} p={[-0.95 + i * 0.127, 1.17, 0]} m={MAT.wood} />
      ))}
      {/* Shisha kiosk */}
      <group position={[-0.45, 0.1, -0.35]}>
        <Box s={[0.8, 0.7, 0.6]} p={[0, 0.35, 0]} m={MAT.glassLight} />
        <Box s={[0.78, 0.5, 0.004]} p={[0, 0.35, 0.302]} m={MAT.windowGlow} shadow={false} />
        <Box s={[0.84, 0.05, 0.64]} p={[0, 0.72, 0]} m={MAT.darkMetal} />
      </group>
      {/* Peshtaxtalar va mevalar */}
      {Array.from({ length: stalls }, (_, s) => (
        <group key={s} position={[0.45 - s * 0.55, 0.1, 0.35]}>
          <RoundedBox args={[0.45, 0.32, 0.32]} radius={0.02} position={[0, 0.16, 0]} castShadow material={MAT.wood} />
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[-0.14 + (i % 3) * 0.14, 0.37, -0.06 + Math.floor(i / 3) * 0.12]} castShadow>
              <sphereGeometry args={[0.055, 14, 10]} />
              <meshPhysicalMaterial color={fruit[(i + s) % fruit.length]} roughness={0.35} clearcoat={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Soyabon (mato) */}
      <mesh position={[0.2, 0.9, 0.82]} rotation={[0.5, 0, 0]} castShadow material={MAT.fabric}>
        <planeGeometry args={[1.4, 0.35]} />
      </mesh>
    </group>
  );
}

/* ---------------- Akademiya (ko'nikma): zamonaviy kampus ---------------- */
function ProAcademy({ level }: P) {
  const floors = 1 + level;
  return (
    <group>
      <RoundedBox args={[2.2, 0.12, 1.9]} radius={0.03} position={[0, 0.06, 0]} receiveShadow material={MAT.stone} />
      {Array.from({ length: floors }, (_, i) => {
        const off = (i % 2 === 0 ? 1 : -1) * 0.12;
        const w = 1.7 - i * 0.12;
        return (
          <group key={i} position={[off, 0.12 + i * 0.36, 0]}>
            <Box s={[w, 0.3, 1.2]} p={[0, 0.15, 0]} m={i % 2 ? MAT.stucco : MAT.wood} />
            <Box s={[w - 0.1, 0.2, 0.01]} p={[0, 0.16, 0.605]} m={MAT.glass} shadow={false} />
            <Box
              s={[(w - 0.1) * 0.4, 0.16, 0.004]}
              p={[-(w - 0.1) * 0.2, 0.16, 0.6]}
              m={MAT.windowGlow}
              shadow={false}
            />
            <Box s={[w + 0.06, 0.04, 1.26]} p={[0, 0.32, 0]} m={MAT.paintWhite} />
          </group>
        );
      })}
      {/* Tomda bitiruvchi qalpoqchasi belgisi */}
      <group position={[0, 0.16 + floors * 0.36, 0]}>
        <Box s={[0.5, 0.04, 0.5]} p={[0, 0.15, 0]} m={MAT.plastic} />
        <mesh position={[0, 0.07, 0]} material={MAT.plastic}>
          <cylinderGeometry args={[0.14, 0.16, 0.12, 24]} />
        </mesh>
        <mesh position={[0.22, 0.08, 0.22]} material={MAT.gold}>
          <sphereGeometry args={[0.03, 10, 8]} />
        </mesh>
      </group>
      {/* Daraxtlar */}
      {[
        [-0.85, 0.7],
        [0.85, 0.72],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.12, z]}>
          <mesh position={[0, 0.18, 0]} material={MAT.darkWood}>
            <cylinderGeometry args={[0.02, 0.03, 0.36, 8]} />
          </mesh>
          <mesh position={[0, 0.45, 0]} castShadow material={MAT.green}>
            <sphereGeometry args={[0.17, 16, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------------- Ustaxona (loyiha): zamonaviy studiya + kran ---------------- */
function Crane() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.4) * 0.6;
  });
  return (
    <group position={[0.75, 0.1, -0.55]}>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[0, 0.1 + i * 0.2, 0]}>
          <Box s={[0.1, 0.02, 0.1]} p={[0, 0, 0]} m={MAT.paintWhite} shadow={false} />
        </group>
      ))}
      {[
        [-0.05, -0.05],
        [0.05, -0.05],
        [-0.05, 0.05],
        [0.05, 0.05],
      ].map(([x, z], i) => (
        <Box key={i} s={[0.015, 1.85, 0.015]} p={[x, 0.95, z]} m={MAT.gold} />
      ))}
      <group ref={ref} position={[0, 1.9, 0]}>
        <Box s={[1.4, 0.06, 0.08]} p={[-0.45, 0, 0]} m={MAT.gold} />
        <Box s={[0.25, 0.14, 0.16]} p={[0.32, 0, 0]} m={MAT.concrete} />
        <Box s={[0.12, 0.1, 0.12]} p={[0, 0.08, 0]} m={MAT.tinted} />
        <mesh position={[-0.95, -0.4, 0]} material={MAT.darkMetal}>
          <cylinderGeometry args={[0.004, 0.004, 0.8, 4]} />
        </mesh>
        <Box s={[0.14, 0.1, 0.14]} p={[-0.95, -0.84, 0]} m={MAT.paintRed} />
      </group>
    </group>
  );
}

function ProWorkshop({ done }: P) {
  return (
    <group>
      <RoundedBox args={[2.2, 0.1, 1.9]} radius={0.03} position={[0, 0.05, 0]} receiveShadow material={MAT.concrete} />
      {/* Korpus: to'q metall, arra tishli tom, tom oynalari */}
      <Box s={[1.5, 0.75, 1.1]} p={[-0.2, 0.475, 0.05]} m={MAT.darkStone} />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[-0.7 + i * 0.5, 0.85, 0.05]}>
          <mesh rotation={[0, 0, 0]} castShadow material={MAT.darkStone}>
            <boxGeometry args={[0.5, 0.02, 1.1]} />
          </mesh>
          <mesh position={[0.12, 0.12, 0]} rotation={[0, 0, -0.9]} material={MAT.glassLight}>
            <boxGeometry args={[0.32, 0.02, 1.08]} />
          </mesh>
          <mesh position={[-0.12, 0.12, 0]} rotation={[0, 0, 0.5]} castShadow material={MAT.darkStone}>
            <boxGeometry args={[0.3, 0.02, 1.1]} />
          </mesh>
        </group>
      ))}
      {/* Katta shisha darvoza, ichida iliq yorug' */}
      <Box s={[0.9, 0.55, 0.01]} p={[-0.2, 0.38, 0.605]} m={MAT.glass} shadow={false} />
      <Box s={[0.85, 0.5, 0.004]} p={[-0.2, 0.38, 0.598]} m={MAT.windowGlow} shadow={false} />
      {[0.15, 0.3, 0.45].map((y) => (
        <Box key={y} s={[0.9, 0.015, 0.02]} p={[-0.2, 0.1 + y, 0.612]} m={MAT.darkMetal} shadow={false} />
      ))}
      {/* Yog'och yashiklar */}
      {[
        [0.75, 0.2, 0.55],
        [0.6, 0.2, 0.7],
        [0.7, 0.38, 0.6],
      ].map((p, i) => (
        <RoundedBox key={i} args={[0.17, 0.17, 0.17]} radius={0.01} position={p as V3} castShadow material={MAT.wood} />
      ))}
      {!done && <Crane />}
    </group>
  );
}

/* ---------------- G'oya: shisha lampochka, ichida yonayotgan tola ---------------- */
function ProLamp() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = 1.15 + Math.sin(clock.elapsedTime * 1.2) * 0.05;
  });
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow material={MAT.stone}>
        <cylinderGeometry args={[0.55, 0.58, 0.12, 40]} />
      </mesh>
      <group ref={ref} position={[0, 1.15, 0]}>
        <mesh>
          <sphereGeometry args={[0.42, 40, 32]} />
          <meshPhysicalMaterial
            color="#fff7e0"
            roughness={0.05}
            metalness={0}
            transparent
            opacity={0.35}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>
        <mesh material={MAT.lightWarm}>
          <torusKnotGeometry args={[0.1, 0.012, 64, 8, 2, 3]} />
        </mesh>
        <pointLight color="#ffcf73" intensity={2.5} distance={3} />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, -0.42 - i * 0.07, 0]} material={i % 2 ? MAT.darkMetal : MAT.aluminium}>
            <cylinderGeometry args={[0.17 - i * 0.012, 0.17 - i * 0.012, 0.065, 28]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export const PRO_BUILDINGS = {
  bank: ProBank,
  ishxona: ProOffice,
  bozor: ProMarket,
  konikma: ProAcademy,
  loyiha: ProWorkshop,
  goya: ProLamp,
} as const;
