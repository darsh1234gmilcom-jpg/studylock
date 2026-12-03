/* eslint-disable react/no-unknown-property */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber/native";
import { Matrix4 } from "three";
import type { Group, InstancedMesh } from "three";

export type Runner3DObstacleKind =
  | "barrier"
  | "gate"
  | "coin"
  | "key"
  | "train"
  | "stairs";

export type Runner3DObstacle = {
  id: string;
  lane: 0 | 1 | 2;
  y: number;
  kind: Runner3DObstacleKind;
};

export type Runner3DEnvironmentProps = {
  obstacles: Runner3DObstacle[];
};

const TRACK_CENTERS = [-3, 0, 3] as const;
const BUILDING_COLORS = ["#F58B72", "#FFD16F", "#66C8BB", "#A88DE0", "#F2A2C1"];
const BUILDING_ACCENTS = ["#36B6B0", "#EE7891", "#5B92D6", "#E89143", "#64A96D"];

function RailTracks() {
  const ties = useRef<InstancedMesh | null>(null);

  useLayoutEffect(() => {
    if (!ties.current) return;
    let index = 0;
    const matrix = new Matrix4();
    for (const center of TRACK_CENTERS) {
      for (let step = 0; step < 40; step += 1) {
        matrix.makeTranslation(center, 0.08, -64 + step * 1.72);
        ties.current.setMatrixAt(index, matrix);
        index += 1;
      }
    }
    ties.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      {TRACK_CENTERS.map((center) => (
        <group key={center}>
          <mesh position={[center, -0.015, -30.4]} receiveShadow>
            <boxGeometry args={[2.62, 0.12, 70]} />
            <meshStandardMaterial color="#9D8C80" roughness={1} />
          </mesh>
          {[-0.73, 0.73].map((offset) => (
            <group key={offset} position={[center + offset, 0.19, -30.4]}>
              <mesh position={[0, -0.095, 0]} receiveShadow>
                <boxGeometry args={[0.31, 0.08, 70]} />
                <meshStandardMaterial color="#667681" metalness={0.62} roughness={0.43} />
              </mesh>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.16, 0.2, 70]} />
                <meshStandardMaterial color="#BCC9CB" metalness={0.82} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.105, 0]}>
                <boxGeometry args={[0.19, 0.035, 70]} />
                <meshStandardMaterial color="#EEF5E8" metalness={0.65} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <mesh position={[center, 0.004, -30.4]}>
            <boxGeometry args={[2.35, 0.012, 70]} />
            <meshStandardMaterial color="#B5A390" roughness={0.98} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={ties} args={[undefined, undefined, 120]} receiveShadow>
        <boxGeometry attach="geometry" args={[2.42, 0.16, 0.34]} />
        <meshStandardMaterial attach="material" color="#77533E" roughness={0.91} />
      </instancedMesh>
    </group>
  );
}

function CarnivalBuilding({
  x,
  z,
  height,
  width,
  color,
  accent,
}: {
  x: number;
  z: number;
  height: number;
  width: number;
  color: string;
  accent: string;
}) {
  const depth = 3.8;
  const facadeZ = depth / 2 + 0.04;
  const windowCount = width > 3.8 ? 3 : 2;
  const windowXs = Array.from({ length: windowCount }, (_, i) =>
    (i - (windowCount - 1) / 2) * (width * 0.28),
  );
  const floors = height > 5.1 ? [2.25, 4.15, 5.9] : [2.3, 4.25];

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.86} />
      </mesh>
      <mesh position={[0, height + 0.13, 0]} castShadow>
        <boxGeometry args={[width + 0.38, 0.26, depth + 0.2]} />
        <meshStandardMaterial color={accent} roughness={0.7} />
      </mesh>
      <mesh position={[0, height - 0.5, facadeZ + 0.01]}>
        <boxGeometry args={[width + 0.05, 0.13, 0.1]} />
        <meshStandardMaterial color="#FFF0CB" roughness={0.75} />
      </mesh>
      {floors.filter((floor) => floor < height - 0.3).flatMap((floor) =>
        windowXs.map((windowX, windowIndex) => (
          <group key={`${floor}-${windowIndex}`} position={[windowX, floor, facadeZ]}>
            <mesh>
              <boxGeometry args={[0.78, 0.96, 0.12]} />
              <meshStandardMaterial color="#F8E7C5" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0, 0.075]}>
              <boxGeometry args={[0.59, 0.74, 0.05]} />
              <meshStandardMaterial color="#65BED0" emissive="#1E5962" emissiveIntensity={0.13} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.11]}>
              <boxGeometry args={[0.045, 0.77, 0.035]} />
              <meshStandardMaterial color="#FFF2D7" roughness={0.8} />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[0, 1.05, facadeZ + 0.03]}>
        <boxGeometry args={[0.82, 1.9, 0.16]} />
        <meshStandardMaterial color="#7C524A" roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.02, facadeZ + 0.13]}>
        <boxGeometry args={[0.91, 0.12, 0.12]} />
        <meshStandardMaterial color="#FFE18B" emissive="#9A6723" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, height + 0.43, 0.18]}>
        <boxGeometry args={[Math.min(width - 0.45, 2.55), 0.34, 0.25]} />
        <meshStandardMaterial color="#FFF1D5" roughness={0.74} />
      </mesh>
      <mesh position={[0, height + 0.43, 0.32]}>
        <boxGeometry args={[Math.min(width - 0.6, 2.26), 0.16, 0.06]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.1} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 2 - 0.16), height / 2, facadeZ + 0.08]}>
          <boxGeometry args={[0.13, height - 0.7, 0.1]} />
          <meshStandardMaterial color={accent} roughness={0.77} />
        </mesh>
      ))}
    </group>
  );
}

function StreetLantern({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.05, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 4.1, 8]} />
        <meshStandardMaterial color="#43616B" metalness={0.55} roughness={0.46} />
      </mesh>
      <mesh position={[0, 4.16, 0]}>
        <boxGeometry args={[0.58, 0.1, 0.52]} />
        <meshStandardMaterial color="#344C58" metalness={0.48} roughness={0.5} />
      </mesh>
      <mesh position={[0, 4.48, 0]} castShadow>
        <boxGeometry args={[0.4, 0.54, 0.38]} />
        <meshStandardMaterial color="#FFE69B" emissive="#FFC95F" emissiveIntensity={0.48} roughness={0.28} />
      </mesh>
      <mesh position={[0, 4.8, 0]}>
        <coneGeometry args={[0.3, 0.2, 6]} />
        <meshStandardMaterial color="#D66D67" roughness={0.72} />
      </mesh>
    </group>
  );
}

function PennantPole({ x, z, color, flip = false }: { x: number; z: number; color: string; flip?: boolean }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.25, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 4.5, 7]} />
        <meshStandardMaterial color="#E4E8D8" metalness={0.25} roughness={0.62} />
      </mesh>
      <mesh position={[flip ? -0.42 : 0.42, 3.82, 0]} rotation={[0, 0, flip ? Math.PI / 2 : -Math.PI / 2]} castShadow>
        <coneGeometry args={[0.43, 0.86, 3]} />
        <meshStandardMaterial color={color} roughness={0.76} side={2} />
      </mesh>
      <mesh position={[0, 4.56, 0]}>
        <sphereGeometry args={[0.11, 8, 6]} />
        <meshStandardMaterial color="#FFD779" metalness={0.4} roughness={0.35} />
      </mesh>
    </group>
  );
}

function FerrisWheel() {
  const center: [number, number, number] = [9.5, 6.0, -53];
  const radius = 3.8;
  return (
    <group position={center}>
      <mesh position={[0, 0, -0.05]} castShadow>
        <torusGeometry args={[radius, 0.14, 8, 36]} />
        <meshStandardMaterial color="#E96575" metalness={0.32} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, -0.07]}>
        <torusGeometry args={[radius * 0.72, 0.085, 7, 32]} />
        <meshStandardMaterial color="#F6B84B" metalness={0.28} roughness={0.42} />
      </mesh>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index * Math.PI) / 4;
        const cabinX = Math.sin(angle) * radius;
        const cabinY = Math.cos(angle) * radius;
        const spokeRotation = angle;
        const cabinColors = ["#52C8C1", "#F3A34B", "#8F8BDB", "#F07F86"];
        return (
          <group key={index}>
            <mesh position={[Math.sin(angle) * radius * 0.49, Math.cos(angle) * radius * 0.49, 0]} rotation={[0, 0, spokeRotation]}>
              <boxGeometry args={[0.085, radius * 0.98, 0.09]} />
              <meshStandardMaterial color="#DDE6E3" metalness={0.52} roughness={0.4} />
            </mesh>
            <group position={[cabinX, cabinY, 0.04]}>
              <mesh position={[0, -0.31, 0]}>
                <boxGeometry args={[0.75, 0.64, 0.62]} />
                <meshStandardMaterial color={cabinColors[index % cabinColors.length]} roughness={0.54} />
              </mesh>
              <mesh position={[0, -0.02, 0]}>
                <boxGeometry args={[0.83, 0.12, 0.68]} />
                <meshStandardMaterial color="#FFE2A0" metalness={0.22} roughness={0.53} />
              </mesh>
            </group>
          </group>
        );
      })}
      <mesh position={[0, 0, 0.1]}>
        <cylinderGeometry args={[0.31, 0.31, 0.34, 12]} />
        <meshStandardMaterial color="#FFE295" metalness={0.54} roughness={0.34} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.18, -3.92, -0.18]} rotation={[0, 0, side * 0.3]} castShadow>
          <boxGeometry args={[0.19, 4.7, 0.18]} />
          <meshStandardMaterial color="#5E91B8" metalness={0.25} roughness={0.61} />
        </mesh>
      ))}
      <mesh position={[0, -6.18, -0.17]} castShadow>
        <boxGeometry args={[3.55, 0.42, 0.7]} />
        <meshStandardMaterial color="#E98964" roughness={0.8} />
      </mesh>
      <mesh position={[0, -6.04, 0.05]}>
        <boxGeometry args={[2.15, 0.16, 0.16]} />
        <meshStandardMaterial color="#F7D274" metalness={0.18} roughness={0.6} />
      </mesh>
    </group>
  );
}

function StationScenery() {
  const buildings = useMemo(() => {
    const items: {
      key: string;
      x: number;
      z: number;
      height: number;
      width: number;
      color: string;
      accent: string;
    }[] = [];
    for (const side of [-1, 1]) {
      for (let index = 0; index < 5; index += 1) {
        items.push({
          key: `${side}-${index}`,
          x: side * (8.35 + (index % 2) * 0.35),
          z: 5 - index * 11.5,
          height: 4.8 + ((index * 7 + (side > 0 ? 2 : 0)) % 4) * 0.62,
          width: index % 2 ? 3.55 : 4.1,
          color: BUILDING_COLORS[(index + (side > 0 ? 2 : 0)) % BUILDING_COLORS.length],
          accent: BUILDING_ACCENTS[(index + (side > 0 ? 1 : 0)) % BUILDING_ACCENTS.length],
        });
      }
    }
    return items;
  }, []);

  return (
    <group>
      <mesh position={[0, -0.26, -28]} receiveShadow>
        <boxGeometry args={[150, 0.42, 104]} />
        <meshStandardMaterial color="#EBCFAF" roughness={0.99} />
      </mesh>
      <mesh position={[0, 15, -82]}>
        <planeGeometry args={[160, 32]} />
        <meshBasicMaterial color="#B5E8EB" side={2} />
      </mesh>
      {buildings.map(({ key, ...building }) => (
        <CarnivalBuilding key={key} {...building} />
      ))}
      {[-1, 1].flatMap((side) =>
        [1, -10, -21, -32, -43].map((z, index) => (
          <group key={`street-${side}-${z}`}>
            <StreetLantern x={side * 6.55} z={z} />
            {index % 2 === 0 ? (
              <PennantPole x={side * 7.15} z={z - 3.5} color={BUILDING_ACCENTS[(index + (side > 0 ? 1 : 0)) % BUILDING_ACCENTS.length]} flip={side > 0} />
            ) : null}
          </group>
        )),
      )}
      <FerrisWheel />
      <group position={[-8.1, 0, -47]}>
        <mesh position={[0, 1.45, 0]} castShadow>
          <boxGeometry args={[3.2, 2.9, 3.2]} />
          <meshStandardMaterial color="#F1A66C" roughness={0.86} />
        </mesh>
        <mesh position={[0, 3.02, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.43, 0.76, 4]} />
          <meshStandardMaterial color="#EA6F83" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.52, 1.64]}>
          <boxGeometry args={[2.52, 1.48, 0.06]} />
          <meshStandardMaterial color="#61BFC0" roughness={0.72} />
        </mesh>
        {[-0.7, 0, 0.7].map((x, index) => (
          <mesh key={x} position={[x, 1.5, 1.7]}>
            <boxGeometry args={[0.48, 1.28, 0.045]} />
            <meshStandardMaterial color={index === 1 ? "#FFDF83" : "#FFF0C4"} emissive="#5E4430" emissiveIntensity={0.08} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function WarningBarrier() {
  return (
    <group position={[0, 0, 0]}>
      {[-0.83, 0.83].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.16, 0.76, 0.18]} />
            <meshStandardMaterial color="#F6B94E" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.08, 0.12]}>
            <boxGeometry args={[0.58, 0.12, 0.44]} />
            <meshStandardMaterial color="#D67C4D" roughness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.83, 0]} castShadow>
        <boxGeometry args={[2.05, 0.49, 0.24]} />
        <meshStandardMaterial color="#FFF1D1" roughness={0.62} />
      </mesh>
      {[-0.68, -0.22, 0.24, 0.7].map((x, index) => (
        <mesh key={x} position={[x, 0.83, 0.14]} rotation={[0, 0, index % 2 ? 0.48 : -0.48]}>
          <boxGeometry args={[0.17, 0.63, 0.045]} />
          <meshStandardMaterial color="#E45E54" roughness={0.64} />
        </mesh>
      ))}
      {[-0.72, 0.72].map((x) => (
        <mesh key={x} position={[x, 1.14, 0.08]}>
          <sphereGeometry args={[0.12, 8, 6]} />
          <meshStandardMaterial color="#FFE07A" emissive="#CB6D1F" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function TicketGate() {
  return (
    <group>
      {[-0.98, 0.98].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <boxGeometry args={[0.19, 2.4, 0.2]} />
            <meshStandardMaterial color="#587F9B" metalness={0.35} roughness={0.52} />
          </mesh>
          <mesh position={[0, 2.48, 0]}>
            <boxGeometry args={[0.36, 0.3, 0.36]} />
            <meshStandardMaterial color="#F8D477" metalness={0.18} roughness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[2.06, 0.22, 0.22]} />
        <meshStandardMaterial color="#EE7580" roughness={0.56} />
      </mesh>
      <mesh position={[0, 0.78, 0.02]} castShadow>
        <boxGeometry args={[1.92, 0.22, 0.2]} />
        <meshStandardMaterial color="#FFF0D0" roughness={0.62} />
      </mesh>
      {[-0.65, -0.22, 0.22, 0.65].map((x, index) => (
        <mesh key={x} position={[x, 0.78, 0.14]} rotation={[0, 0, index % 2 ? 0.48 : -0.48]}>
          <boxGeometry args={[0.13, 0.28, 0.035]} />
          <meshStandardMaterial color="#E65C60" roughness={0.62} />
        </mesh>
      ))}
      <mesh position={[0, 2.25, 0.15]}>
        <boxGeometry args={[0.66, 0.32, 0.06]} />
        <meshStandardMaterial color="#45B8B2" emissive="#1C6669" emissiveIntensity={0.13} />
      </mesh>
    </group>
  );
}

function TrainCar() {
  const wheelPositions = [-1.82, -0.62, 0.62, 1.82];
  return (
    <group>
      <mesh position={[0, 1.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.52, 1.76, 5.45]} />
        <meshStandardMaterial color="#3C9F9E" metalness={0.12} roughness={0.47} />
      </mesh>
      <mesh position={[0, 2.29, -0.03]} castShadow>
        <boxGeometry args={[2.38, 0.16, 5.15]} />
        <meshStandardMaterial color="#E8B84F" metalness={0.14} roughness={0.48} />
      </mesh>
      <mesh position={[0, 2.19, 1.55]}>
        <boxGeometry args={[1.24, 0.18, 1.18]} />
        <meshStandardMaterial color="#D5DAD1" metalness={0.52} roughness={0.39} />
      </mesh>
      <mesh position={[0, 0.61, 0]} castShadow>
        <boxGeometry args={[2.34, 0.34, 4.9]} />
        <meshStandardMaterial color="#404D5A" metalness={0.56} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.91, 2.77]} castShadow>
        <boxGeometry args={[2.46, 0.25, 0.2]} />
        <meshStandardMaterial color="#D95E56" metalness={0.15} roughness={0.48} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <group key={x} position={[x, 1.53, 2.78]}>
          <mesh>
            <boxGeometry args={[0.77, 0.76, 0.1]} />
            <meshStandardMaterial color="#E9DCC4" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.62, 0.61, 0.05]} />
            <meshStandardMaterial color="#385A73" metalness={0.33} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.2, 0.11]}>
            <boxGeometry args={[0.08, 0.08, 0.03]} />
            <meshStandardMaterial color="#9ADBE0" emissive="#63B5C2" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.55, 2.86]}>
        <boxGeometry args={[0.28, 0.79, 0.08]} />
        <meshStandardMaterial color="#F3D6A5" roughness={0.66} />
      </mesh>
      {[-0.94, 0.94].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {wheelPositions.map((z) => (
            <group key={z} position={[0, 0.4, z]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.34, 0.34, 0.26, 10]} />
                <meshStandardMaterial color="#344452" metalness={0.65} roughness={0.42} />
              </mesh>
              <mesh position={[x < 0 ? -0.14 : 0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.15, 0.15, 0.04, 8]} />
                <meshStandardMaterial color="#C7A46A" metalness={0.63} roughness={0.34} />
              </mesh>
            </group>
          ))}
          {[-1.75, 1.75].map((z) => (
            <mesh key={z} position={[x < 0 ? -0.18 : 0.18, 0.43, z]}>
              <boxGeometry args={[0.3, 0.1, 0.36]} />
              <meshStandardMaterial color="#667984" metalness={0.54} roughness={0.48} />
            </mesh>
          ))}
          {[-1.55, -0.52, 0.52, 1.55].map((z) => (
            <group key={`side-window-${z}`} position={[x * 1.27, 1.66, z]}>
              <mesh>
                <boxGeometry args={[0.06, 0.65, 0.82]} />
                <meshStandardMaterial color="#F0DFBF" roughness={0.6} />
              </mesh>
              <mesh position={[x < 0 ? -0.045 : 0.045, 0, 0]}>
                <boxGeometry args={[0.045, 0.49, 0.66]} />
                <meshStandardMaterial color="#31576E" metalness={0.32} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.91, 2.91]}>
          <sphereGeometry args={[0.16, 10, 7]} />
          <meshStandardMaterial color="#FFF2A1" emissive="#FFCB54" emissiveIntensity={0.62} roughness={0.26} />
        </mesh>
      ))}
      <mesh position={[0, 0.59, 2.96]}>
        <boxGeometry args={[1.42, 0.2, 0.19]} />
        <meshStandardMaterial color="#E8C578" metalness={0.25} roughness={0.55} />
      </mesh>
    </group>
  );
}

function GroundStairs() {
  return (
    <group>
      {Array.from({ length: 5 }, (_, index) => {
        const height = 0.24 + index * 0.17;
        const z = 1.22 - index * 0.63;
        return (
          <group key={index} position={[0, 0, z]}>
            <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.16, height, 0.68]} />
              <meshStandardMaterial color={index % 2 ? "#F3BA60" : "#E99B61"} roughness={0.84} />
            </mesh>
            <mesh position={[0, height + 0.012, 0]}>
              <boxGeometry args={[2.12, 0.035, 0.62]} />
              <meshStandardMaterial color="#FFE5A6" roughness={0.76} />
            </mesh>
          </group>
        );
      })}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 1.13, 0.39, -0.03]} rotation={[0, 0, side * -0.09]} castShadow>
          <boxGeometry args={[0.11, 0.78, 3.4]} />
          <meshStandardMaterial color="#60A6A0" roughness={0.63} />
        </mesh>
      ))}
    </group>
  );
}

function Collectible({ kind }: { kind: "coin" | "key" }) {
  const token = useRef<Group | null>(null);
  useFrame((_, delta) => {
    if (!token.current) return;
    token.current.rotation.y += delta * (kind === "coin" ? 1.45 : 0.82);
    token.current.position.y = 1.32 + Math.sin(Date.now() * 0.0024) * 0.1;
  });

  if (kind === "coin") {
    return (
      <group ref={token} position={[0, 1.32, 0]}>
        <mesh castShadow>
          <torusGeometry args={[0.48, 0.13, 10, 24]} />
          <meshStandardMaterial color="#FFD04F" metalness={0.77} roughness={0.24} emissive="#9A5E0D" emissiveIntensity={0.12} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.37, 0.37, 0.1, 20]} />
          <meshStandardMaterial color="#F9B936" metalness={0.72} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <torusGeometry args={[0.2, 0.035, 6, 16]} />
          <meshStandardMaterial color="#FFF0A0" metalness={0.62} roughness={0.26} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={token} position={[0, 1.38, 0]} rotation={[0, 0, -0.25]}>
      <mesh position={[-0.3, 0.16, 0]} castShadow>
        <torusGeometry args={[0.32, 0.09, 8, 20]} />
        <meshStandardMaterial color="#FFE078" metalness={0.78} roughness={0.22} emissive="#7F5A18" emissiveIntensity={0.16} />
      </mesh>
      <mesh position={[0.37, -0.12, 0]} castShadow>
        <boxGeometry args={[0.92, 0.15, 0.14]} />
        <meshStandardMaterial color="#E7B94D" metalness={0.79} roughness={0.24} />
      </mesh>
      <mesh position={[0.69, -0.25, 0]}>
        <boxGeometry args={[0.15, 0.31, 0.14]} />
        <meshStandardMaterial color="#F4D16D" metalness={0.75} roughness={0.26} />
      </mesh>
      <mesh position={[0.36, -0.27, 0]}>
        <boxGeometry args={[0.15, 0.2, 0.14]} />
        <meshStandardMaterial color="#F4D16D" metalness={0.75} roughness={0.26} />
      </mesh>
    </group>
  );
}

function DynamicObstacle({ obstacle }: { obstacle: Runner3DObstacle }) {
  const z = -48 + obstacle.y * 52;
  const x = (obstacle.lane - 1) * 3;
  return (
    <group key={obstacle.id} position={[x, 0, z]}>
      {obstacle.kind === "barrier" ? <WarningBarrier /> : null}
      {obstacle.kind === "gate" ? <TicketGate /> : null}
      {obstacle.kind === "coin" || obstacle.kind === "key" ? <Collectible kind={obstacle.kind} /> : null}
      {obstacle.kind === "train" ? <TrainCar /> : null}
      {obstacle.kind === "stairs" ? <GroundStairs /> : null}
    </group>
  );
}

export function Runner3DEnvironment({ obstacles }: Runner3DEnvironmentProps) {
  return (
    <group>
      <ambientLight intensity={0.86} color="#F3F7EF" />
      <hemisphereLight args={["#E3FAF8", "#A17860", 0.66]} />
      <directionalLight
        position={[-9, 16, 8]}
        intensity={2.0}
        color="#FFF0D2"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-far={70}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={22}
        shadow-camera-bottom={-12}
      />
      <directionalLight position={[9, 8, -28]} intensity={0.68} color="#B9EDFF" />
      <StationScenery />
      <RailTracks />
      {obstacles.map((obstacle) => (
        <DynamicObstacle key={obstacle.id} obstacle={obstacle} />
      ))}
    </group>
  );
}
