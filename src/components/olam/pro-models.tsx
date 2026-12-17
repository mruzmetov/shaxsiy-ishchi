"use client";

/**
 * Zamonaviy, realistik maketlar (PBR materiallar, silliq qirralar, mayda detallar).
 * Hammasi kodda yasaladi: tashqi 3D fayl yo'q. Har biri ~2x2 birlik maydonga sig'adi.
 */
import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from "three";
import { MAT, screenTexture } from "./materials";

type V3 = [number, number, number];

/** Kichik zamonaviy taglik: maket uni ustida "ko'rgazmada" turadi */
function Pedestal({ r = 0.75 }: { r?: number }) {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow material={MAT.stone}>
        <cylinderGeometry args={[r, r * 1.04, 0.08, 48]} />
      </mesh>
      <mesh position={[0, 0.085, 0]} material={MAT.lightWhite}>
        <torusGeometry args={[r * 0.98, 0.006, 6, 64]} />
      </mesh>
    </group>
  );
}

/* ---------------- Telefon (zamonaviy flagman) ---------------- */
export function ProPhone() {
  const screen = useMemo(() => screenTexture("#4c1d95", "#f97316", { clock: true }), []);
  const lenses: [number, number][] = [
    [-0.13, 0.13],
    [0.09, 0.02],
    [-0.13, -0.09],
  ];
  return (
    <group position={[0, 0.02, 0]}>
      <Pedestal r={0.62} />
      <group position={[0, 1.2, 0]} rotation={[-0.12, 0.55, 0.04]}>
        {/* Titan ramka */}
        <RoundedBox args={[1.0, 2.06, 0.1]} radius={0.05} smoothness={6} castShadow material={MAT.titanium} />
        {/* Old shisha va ekran */}
        <RoundedBox args={[0.97, 2.03, 0.012]} radius={0.006} position={[0, 0, 0.051]} material={MAT.tinted} />
        <mesh position={[0, 0, 0.0585]}>
          <planeGeometry args={[0.9, 1.95]} />
          <meshBasicMaterial map={screen} toneMapped={false} />
        </mesh>
        {/* Dinamik orolcha */}
        <mesh position={[0, 0.88, 0.06]} rotation={[0, 0, Math.PI / 2]} material={MAT.plastic}>
          <capsuleGeometry args={[0.032, 0.17, 6, 16]} />
        </mesh>
        {/* Orqa matli shisha */}
        <RoundedBox args={[0.97, 2.03, 0.01]} radius={0.005} position={[0, 0, -0.051]}>
          <meshPhysicalMaterial color="#8a847c" roughness={0.55} metalness={0.2} clearcoat={0.4} />
        </RoundedBox>
        {/* Kamera platosi */}
        <RoundedBox
          args={[0.5, 0.5, 0.03]}
          radius={0.09}
          smoothness={6}
          position={[-0.2, 0.7, -0.065]}
          material={MAT.titanium}
        />
        {lenses.map(([x, y], i) => (
          <group key={i} position={[-0.2 + x, 0.7 + y, -0.085]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={MAT.chrome}>
              <cylinderGeometry args={[0.085, 0.09, 0.04, 32]} />
            </mesh>
            <mesh position={[0, -0.021, 0]} material={MAT.lens}>
              <cylinderGeometry args={[0.065, 0.065, 0.005, 32]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.07, 0.83, -0.083]} rotation={[Math.PI / 2, 0, 0]} material={MAT.lightWarm}>
          <cylinderGeometry args={[0.025, 0.025, 0.01, 16]} />
        </mesh>
        {/* Yon tugmalar */}
        {[0.45, 0.2].map((y) => (
          <RoundedBox
            key={y}
            args={[0.02, 0.17, 0.04]}
            radius={0.008}
            position={[-0.505, y, 0]}
            material={MAT.titanium}
          />
        ))}
        <RoundedBox args={[0.02, 0.26, 0.04]} radius={0.008} position={[0.505, 0.35, 0]} material={MAT.titanium} />
      </group>
    </group>
  );
}

/* ---------------- Mashina (zamonaviy elektromobil) ---------------- */
function useCarGeometry() {
  return useMemo(() => {
    // Yon profil (X: old → orqa, Y: balandlik); Z bo'ylab cho'ziladi
    const body = new Shape();
    body.moveTo(-1.05, 0.18);
    body.lineTo(1.0, 0.18);
    body.quadraticCurveTo(1.12, 0.2, 1.1, 0.38);
    body.quadraticCurveTo(1.05, 0.52, 0.7, 0.56); // kapot
    body.lineTo(-0.85, 0.6);
    body.quadraticCurveTo(-1.08, 0.58, -1.08, 0.42); // bagaj
    body.lineTo(-1.05, 0.18);
    const bodyGeo = new ExtrudeGeometry(body, {
      depth: 0.86,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 6,
      curveSegments: 24,
    });
    bodyGeo.translate(0, 0, -0.43);

    const cabin = new Shape();
    cabin.moveTo(0.62, 0.55);
    cabin.quadraticCurveTo(0.25, 0.92, -0.15, 0.93); // old oyna → tom
    cabin.quadraticCurveTo(-0.6, 0.92, -0.86, 0.6); // orqa oyna
    cabin.lineTo(0.62, 0.55);
    const cabinGeo = new ExtrudeGeometry(cabin, {
      depth: 0.7,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 5,
      curveSegments: 24,
    });
    cabinGeo.translate(0, 0, -0.35);
    return { bodyGeo, cabinGeo };
  }, []);
}

function Wheel({ p }: { p: V3 }) {
  return (
    <group position={p} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow material={MAT.rubber}>
        <torusGeometry args={[0.165, 0.075, 16, 40]} />
      </mesh>
      <mesh material={MAT.darkMetal}>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 32]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[0, p[2] > 0 ? 0.062 : -0.062, 0]}
          rotation={[0, (i / 5) * Math.PI * 2, 0]}
          material={MAT.aluminium}
        >
          <boxGeometry args={[0.03, 0.012, 0.27]} />
        </mesh>
      ))}
    </group>
  );
}

export function ProCar({ paint = MAT.paintRed }: { paint?: typeof MAT.paintRed }) {
  const { bodyGeo, cabinGeo } = useCarGeometry();
  const wheels: V3[] = [
    [0.7, 0.24, 0.47],
    [-0.68, 0.24, 0.47],
    [0.7, 0.24, -0.47],
    [-0.68, 0.24, -0.47],
  ];
  return (
    <group rotation={[0, -0.65, 0]} position={[0, 0.02, 0]}>
      <mesh geometry={bodyGeo} castShadow receiveShadow material={paint} />
      <mesh geometry={cabinGeo} castShadow material={MAT.tinted} />
      {/* Panorama tom chizig'i */}
      <mesh position={[-0.12, 0.995, 0]} material={MAT.darkMetal}>
        <boxGeometry args={[0.5, 0.008, 0.78]} />
      </mesh>
      {wheels.map((p, i) => (
        <Wheel key={i} p={p} />
      ))}
      {/* Old va orqa chiroq chiziqlari */}
      <mesh position={[1.14, 0.42, 0]} rotation={[0, 0, -0.5]} material={MAT.lightWhite}>
        <boxGeometry args={[0.02, 0.035, 0.95]} />
      </mesh>
      <mesh position={[-1.13, 0.5, 0]} material={MAT.lightRed}>
        <boxGeometry args={[0.02, 0.04, 0.96]} />
      </mesh>
      {/* Yon ko'zgular */}
      {[0.52, -0.52].map((z) => (
        <mesh key={z} position={[0.48, 0.66, z]} material={paint}>
          <sphereGeometry args={[0.06, 16, 12]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------- Uy (zamonaviy villa) ---------------- */
export function ProHouse() {
  const slats = Array.from({ length: 14 }, (_, i) => -0.62 + i * 0.095);
  return (
    <group rotation={[0, -0.55, 0]} position={[0, 0.02, 0]}>
      {/* Hovli plitasi va basseyn */}
      <RoundedBox args={[2.2, 0.08, 1.9]} radius={0.03} position={[0, 0.04, 0]} receiveShadow material={MAT.stone} />
      <mesh position={[0.55, 0.085, 0.55]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.water}>
        <planeGeometry args={[0.85, 0.55]} />
      </mesh>
      {/* 1-qavat: oq devor + katta oynalar */}
      <mesh position={[-0.25, 0.42, -0.2]} castShadow receiveShadow material={MAT.stucco}>
        <boxGeometry args={[1.4, 0.68, 1.1]} />
      </mesh>
      <mesh position={[-0.25, 0.4, 0.352]} material={MAT.glassLight}>
        <boxGeometry args={[1.1, 0.5, 0.01]} />
      </mesh>
      {[-0.7, -0.25, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.4, 0.358]} material={MAT.darkMetal}>
          <boxGeometry args={[0.02, 0.52, 0.015]} />
        </mesh>
      ))}
      <mesh position={[-0.25, 0.395, 0.345]} material={MAT.windowGlow}>
        <boxGeometry args={[1.05, 0.46, 0.002]} />
      </mesh>
      {/* Plita (qavatlar orasi) */}
      <mesh position={[-0.1, 0.79, -0.1]} castShadow material={MAT.stucco}>
        <boxGeometry args={[1.85, 0.06, 1.45]} />
      </mesh>
      {/* 2-qavat: konsolli, yog'och qoplama */}
      <group position={[0.05, 1.12, -0.25]}>
        <mesh castShadow material={MAT.darkWood}>
          <boxGeometry args={[1.35, 0.6, 0.95]} />
        </mesh>
        {slats.map((x) => (
          <mesh key={x} position={[x, 0, 0.48]} material={MAT.wood}>
            <boxGeometry args={[0.05, 0.6, 0.02]} />
          </mesh>
        ))}
        <mesh position={[0.68, 0, 0]} material={MAT.glass}>
          <boxGeometry args={[0.01, 0.42, 0.75]} />
        </mesh>
      </group>
      {/* Tom */}
      <mesh position={[0.05, 1.45, -0.22]} castShadow material={MAT.stucco}>
        <boxGeometry args={[1.6, 0.06, 1.15]} />
      </mesh>
      {/* Daraxt va butalar */}
      <group position={[-0.85, 0.08, 0.6]}>
        <mesh position={[0, 0.25, 0]} material={MAT.darkWood}>
          <cylinderGeometry args={[0.025, 0.035, 0.5, 8]} />
        </mesh>
        <mesh position={[0, 0.6, 0]} castShadow material={MAT.green}>
          <sphereGeometry args={[0.22, 20, 16]} />
        </mesh>
      </group>
      {[
        [0.0, 0.12, 0.7],
        [0.15, 0.12, 0.72],
      ].map((p, i) => (
        <mesh key={i} position={p as V3} castShadow material={MAT.greenLight}>
          <sphereGeometry args={[0.09, 14, 10]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------- Samolyot (zamonaviy layner) ---------------- */
function usePlaneGeometry() {
  return useMemo(() => {
    // Fyuzelyaj: lathe profili (Y o'qi bo'ylab), keyin X ga buriladi
    const prof = [
      [0, -1.05],
      [0.06, -1.02],
      [0.12, -0.95],
      [0.16, -0.82],
      [0.17, -0.6],
      [0.17, 0.5],
      [0.15, 0.75],
      [0.1, 0.95],
      [0.04, 1.08],
      [0, 1.1],
    ].map(([r, y]) => new Vector2(r, y));
    const fus = new LatheGeometry(prof, 40);
    fus.rotateZ(-Math.PI / 2);

    const wing = new Shape();
    wing.moveTo(0.25, 0);
    wing.lineTo(-0.2, 0);
    wing.lineTo(-0.48, 1.05);
    wing.lineTo(-0.3, 1.08);
    wing.lineTo(0.25, 0);
    const wingGeo = new ExtrudeGeometry(wing, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    wingGeo.rotateX(Math.PI / 2);

    const fin = new Shape();
    fin.moveTo(-0.65, 0);
    fin.lineTo(-0.98, 0);
    fin.lineTo(-1.08, 0.42);
    fin.lineTo(-0.92, 0.42);
    fin.lineTo(-0.65, 0);
    const finGeo = new ExtrudeGeometry(fin, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    finGeo.translate(0, 0, -0.0125);
    return { fus, wingGeo, finGeo };
  }, []);
}

export function ProPlane() {
  const { fus, wingGeo, finGeo } = usePlaneGeometry();
  const windows = Array.from({ length: 13 }, (_, i) => -0.55 + i * 0.09);
  return (
    <group position={[0, 1.0, 0]} rotation={[0.08, -0.6, 0.12]} scale={0.95}>
      <mesh geometry={fus} castShadow material={MAT.paintWhite} />
      {/* Oynalar qatori */}
      {[1, -1].map((s) =>
        windows.map((x) => (
          <mesh key={`${s}${x}`} position={[x, 0.05, s * 0.166]} material={MAT.tinted}>
            <boxGeometry args={[0.035, 0.035, 0.01]} />
          </mesh>
        )),
      )}
      {/* Kabina oynasi */}
      <mesh position={[0.92, 0.07, 0]} rotation={[0, 0, -0.45]} material={MAT.tinted}>
        <boxGeometry args={[0.1, 0.05, 0.16]} />
      </mesh>
      {/* Qanotlar */}
      {[1, -1].map((s) => (
        <group key={s} scale={[1, 1, s]} position={[0.05, -0.06, 0]} rotation={[s * 0.06, 0, 0]}>
          <mesh geometry={wingGeo} castShadow material={MAT.paintWhite} />
          {/* Dvigatel */}
          <group position={[0.05, -0.1, 0.42]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow material={MAT.aluminium}>
              <cylinderGeometry args={[0.075, 0.065, 0.32, 24]} />
            </mesh>
            <mesh position={[0.161, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT.darkMetal}>
              <cylinderGeometry args={[0.06, 0.06, 0.005, 24]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* Dum: vertikal va gorizontal stabilizatorlar */}
      <mesh geometry={finGeo} castShadow material={MAT.paintBlue} />
      {[1, -1].map((s) => (
        <mesh key={s} position={[-0.9, 0.04, s * 0.22]} rotation={[0, s * 0.35, 0]} material={MAT.paintWhite}>
          <boxGeometry args={[0.18, 0.02, 0.36]} />
        </mesh>
      ))}
      {/* Fyuzelyajdagi chiziq */}
      <mesh position={[0, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT.paintBlue}>
        <cylinderGeometry args={[0.1715, 0.1715, 1.1, 40, 1, true, Math.PI * 0.95, Math.PI * 0.1]} />
      </mesh>
    </group>
  );
}

/* ---------------- Noutbuk ---------------- */
export function ProLaptop() {
  const screen = useMemo(() => screenTexture("#0f172a", "#2563eb"), []);
  return (
    <group position={[0, 0.02, 0]} rotation={[0, -0.45, 0]}>
      <Pedestal r={0.95} />
      <group position={[0, 0.09, 0]}>
        <RoundedBox
          args={[1.7, 0.05, 1.15]}
          radius={0.02}
          smoothness={4}
          position={[0, 0.025, 0]}
          castShadow
          material={MAT.aluminium}
        />
        <mesh position={[0, 0.052, 0.12]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.plastic}>
          <planeGeometry args={[1.45, 0.55]} />
        </mesh>
        <RoundedBox args={[0.6, 0.004, 0.36]} radius={0.002} position={[0, 0.052, 0.4]} material={MAT.darkMetal} />
        <group position={[0, 0.05, -0.56]} rotation={[-0.32, 0, 0]}>
          <RoundedBox
            args={[1.7, 1.1, 0.03]}
            radius={0.02}
            smoothness={4}
            position={[0, 0.55, 0]}
            castShadow
            material={MAT.aluminium}
          />
          <mesh position={[0, 0.56, 0.017]} material={MAT.tinted}>
            <planeGeometry args={[1.64, 1.04]} />
          </mesh>
          <mesh position={[0, 0.57, 0.018]}>
            <planeGeometry args={[1.55, 0.95]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
