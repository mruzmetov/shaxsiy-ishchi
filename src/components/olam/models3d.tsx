"use client";

/**
 * 3D maketlar: oddiy geometrik shakllardan yig'ilgan past poligonli modellar.
 * Har biri taxminan 2x2 birlik maydonga sig'adi, balandligi ~2 birlik.
 */
import { RoundedBox } from "@react-three/drei";
import type { ModelKey3D } from "@/lib/world/models";
import { ProCar, ProHouse, ProLaptop, ProPhone, ProPlane } from "./pro-models";

const M = ({ c, e, metal = 0, rough = 0.6 }: { c: string; e?: string; metal?: number; rough?: number }) => (
  <meshStandardMaterial
    color={c}
    emissive={e ?? "#000"}
    emissiveIntensity={e ? 0.6 : 0}
    metalness={metal}
    roughness={rough}
  />
);

function Watch() {
  return (
    <group position={[0, 1, 0]} rotation={[0.2, -0.5, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.7, 0.16, 12, 40]} />
        <M c="#2d3340" rough={0.8} />
      </mesh>
      <RoundedBox
        args={[0.7, 0.85, 0.22]}
        radius={0.12}
        position={[0, 0, 0.72]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <M c="#9aa0a8" metal={0.8} rough={0.2} />
      </RoundedBox>
      <mesh position={[0, 0.12, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.58, 0.72]} />
        <meshStandardMaterial color="#0b0f17" emissive="#22c55e" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function Book() {
  const colors = ["#2f6fde", "#e0a030", "#3aa56b"];
  return (
    <group rotation={[0, -0.4, 0]}>
      {colors.map((c, i) => (
        <group key={c} position={[0, 0.12 + i * 0.26, 0]} rotation={[0, i * 0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.4, 0.24, 1.0]} />
            <M c={c} />
          </mesh>
          <mesh position={[0.04, 0, 0]}>
            <boxGeometry args={[1.34, 0.2, 1.02]} />
            <M c="#fbf6ea" />
          </mesh>
        </group>
      ))}
      <group position={[0, 0.95, 0]} rotation={[-0.3, 0.2, 0]}>
        <mesh position={[-0.35, 0, 0]} rotation={[0, 0, 0.12]} castShadow>
          <boxGeometry args={[0.7, 0.04, 0.95]} />
          <M c="#fbf6ea" />
        </mesh>
        <mesh position={[0.35, 0, 0]} rotation={[0, 0, -0.12]} castShadow>
          <boxGeometry args={[0.7, 0.04, 0.95]} />
          <M c="#fbf6ea" />
        </mesh>
      </group>
    </group>
  );
}

function Cap() {
  return (
    <group position={[0, 0.6, 0]} rotation={[0, -0.5, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.55, 0.6, 0.5, 24]} />
        <M c="#1f2937" />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[1.5, 0.08, 1.5]} />
        <M c="#111827" />
      </mesh>
      <mesh position={[0.55, 0.05, 0.55]}>
        <cylinderGeometry args={[0.02, 0.02, 0.5, 6]} />
        <M c="#f2c230" />
      </mesh>
      <mesh position={[0.55, -0.2, 0.55]}>
        <coneGeometry args={[0.08, 0.2, 8]} />
        <M c="#f2c230" />
      </mesh>
      <mesh position={[-0.2, -0.25, 0.9]} rotation={[0, 0.4, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 1, 16]} />
        <M c="#fbf6ea" />
      </mesh>
    </group>
  );
}

function Dumbbell() {
  return (
    <group position={[0, 0.4, 0]} rotation={[0, -0.6, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.8, 12]} />
        <M c="#9aa3ad" metal={0.8} rough={0.3} />
      </mesh>
      {[-0.65, -0.45, 0.45, 0.65].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.16, 24]} />
          <M c="#23272e" />
        </mesh>
      ))}
    </group>
  );
}

function Guitar() {
  return (
    <group position={[0, 0.1, 0]} rotation={[0.15, -0.5, 0.2]}>
      {[
        [0, 0.55, 0.55],
        [0, 1.15, 0.42],
      ].map(([x, y, r], i) => (
        <mesh key={i} position={[x, y, 0]} scale={[1, 1, 0.35]} castShadow>
          <sphereGeometry args={[r, 24, 16]} />
          <M c="#c9772f" rough={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.8, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.02, 20]} />
        <M c="#2b1a0e" />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow>
        <boxGeometry args={[0.14, 1.3, 0.08]} />
        <M c="#3b2414" />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <boxGeometry args={[0.24, 0.3, 0.08]} />
        <M c="#2b1a0e" />
      </mesh>
    </group>
  );
}

function Ring() {
  return (
    <group position={[0, 0.9, 0]} rotation={[0.3, -0.4, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.6, 0.12, 16, 48]} />
        <M c="#f2c230" metal={0.9} rough={0.2} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <octahedronGeometry args={[0.26]} />
        <meshStandardMaterial
          color="#dff6ff"
          emissive="#9be7ff"
          emissiveIntensity={0.4}
          metalness={0.2}
          roughness={0.05}
        />
      </mesh>
    </group>
  );
}

function Coins() {
  const stacks: [number, number, number][] = [
    [-0.45, 0.2, 6],
    [0.35, -0.25, 9],
    [0.3, 0.5, 4],
  ];
  return (
    <group>
      {stacks.map(([x, z, n], s) =>
        Array.from({ length: n }, (_, i) => (
          <mesh key={`${s}-${i}`} position={[x + Math.sin(i) * 0.02, 0.06 + i * 0.12, z]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 24]} />
            <M c="#f2c230" metal={0.85} rough={0.25} />
          </mesh>
        )),
      )}
      <mesh position={[-0.1, 1.6, 0]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
        <cylinderGeometry args={[0.45, 0.45, 0.08, 32]} />
        <M c="#f7d250" e="#7a5a00" metal={0.9} rough={0.2} />
      </mesh>
    </group>
  );
}

function Rocket() {
  return (
    <group position={[0, 0.1, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.36, 1.4, 24]} />
        <M c="#f1f3f6" />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <coneGeometry args={[0.32, 0.6, 24]} />
        <M c="#e0413a" />
      </mesh>
      <mesh position={[0, 1.25, 0.33]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.04, 20]} />
        <meshStandardMaterial color="#7cc4ff" emissive="#4aa3ff" emissiveIntensity={0.4} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[Math.cos((i * 2 * Math.PI) / 3) * 0.38, 0.45, Math.sin((i * 2 * Math.PI) / 3) * 0.38]}
          rotation={[0, (-i * 2 * Math.PI) / 3, 0]}
          castShadow
        >
          <boxGeometry args={[0.3, 0.5, 0.05]} />
          <M c="#e0413a" />
        </mesh>
      ))}
      <mesh position={[0, 0.15, 0]}>
        <coneGeometry args={[0.25, 0.5, 16]} />
        <meshStandardMaterial color="#ffb347" emissive="#ff7a00" emissiveIntensity={1} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function Camera() {
  return (
    <group position={[0, 0.55, 0]} rotation={[0, -0.6, 0]}>
      <RoundedBox args={[1.5, 0.9, 0.6]} radius={0.1} castShadow>
        <M c="#22252b" />
      </RoundedBox>
      <mesh position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.36, 0.4, 28]} />
        <M c="#111" metal={0.5} rough={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.02, 28]} />
        <meshStandardMaterial color="#20304a" emissive="#5a7cff" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0.45, 0.55, 0]}>
        <boxGeometry args={[0.3, 0.2, 0.3]} />
        <M c="#33363d" />
      </mesh>
    </group>
  );
}

function Trophy() {
  return (
    <group>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.8, 0.3, 0.8]} />
        <M c="#3b2a20" />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.15, 0.5, 16]} />
        <M c="#f2c230" metal={0.9} rough={0.2} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.2, 0.8, 24, 1, true]} />
        <meshStandardMaterial color="#f2c230" metalness={0.9} roughness={0.2} side={2} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.2, 0.05, 8, 20, Math.PI]} />
          <M c="#f2c230" metal={0.9} rough={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function Heart() {
  return (
    <group position={[0, 1.0, 0]} rotation={[0, -0.4, Math.PI]} scale={0.9}>
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, -0.25, 0]} castShadow>
          <sphereGeometry args={[0.48, 24, 16]} />
          <M c="#ef4b6c" e="#7a1028" rough={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0.25, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.85, 1.1, 4]} />
        <M c="#ef4b6c" e="#7a1028" rough={0.35} />
      </mesh>
    </group>
  );
}

function Gift() {
  return (
    <group rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.1, 1, 1.1]} />
        <M c="#8b5cf6" />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[1.2, 0.18, 1.2]} />
        <M c="#7c3aed" />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.18, 1.18, 1.14]} />
        <M c="#fbbf24" />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[1.14, 1.18, 0.18]} />
        <M c="#fbbf24" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 1.28, 0]} rotation={[0, 0, s * 0.6]}>
          <torusGeometry args={[0.16, 0.05, 8, 20]} />
          <M c="#fbbf24" />
        </mesh>
      ))}
    </group>
  );
}

const MAP: Record<ModelKey3D, () => React.JSX.Element> = {
  telefon: ProPhone,
  noutbuk: ProLaptop,
  soat: Watch,
  mashina: () => <ProCar />,
  uy: ProHouse,
  samolyot: ProPlane,
  kitob: Book,
  diplom: Cap,
  sport: Dumbbell,
  gitara: Guitar,
  uzuk: Ring,
  tangalar: Coins,
  raketa: Rocket,
  kamera: Camera,
  kubok: Trophy,
  yurak: Heart,
  sovga: Gift,
};

export function Maket({ model }: { model: ModelKey3D }) {
  const C = MAP[model];
  return <C />;
}
