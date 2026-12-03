/* eslint-disable react/no-unknown-property */
import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber/native";
import type { Group } from "three";
import type { RunnerCharacter } from "../../lib/charactersShop";

type RunnerAvatar3DProps = {
  character: RunnerCharacter;
  lane: 0 | 1 | 2;
  pose: "run" | "jump" | "slide";
  isRunning: boolean;
  onTrainRoof: boolean;
};

const SKIN = "#B96F50";
const soleColor = "#F8F4E8";

/** Original low-poly runner, facing away from the camera (toward -Z). */
export function RunnerAvatar3D({
  character,
  lane,
  pose,
  isRunning,
  onTrainRoof,
}: RunnerAvatar3DProps) {
  const root = useRef<Group | null>(null);
  const body = useRef<Group | null>(null);
  const leftArm = useRef<Group | null>(null);
  const rightArm = useRef<Group | null>(null);
  const leftLeg = useRef<Group | null>(null);
  const rightLeg = useRef<Group | null>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const blend = 1 - Math.exp(-delta * 12);
    const running = isRunning && pose === "run";
    const swing = running ? Math.sin(t * 11) * 0.62 : 0;

    if (root.current) {
      root.current.position.set((lane - 1) * 3, onTrainRoof ? 1.25 : 0, 2.5);
    }
    if (body.current) {
      const slide = pose === "slide";
      const jump = pose === "jump";
      const targetY = slide ? 0.48 : jump ? 0.9 : running ? Math.abs(Math.sin(t * 22)) * 0.055 : 0;
      const targetScaleY = slide ? 0.62 : 1;
      body.current.position.y += (targetY - body.current.position.y) * blend;
      body.current.scale.y += (targetScaleY - body.current.scale.y) * blend;
      body.current.rotation.x += ((slide ? 0.28 : jump ? -0.12 : 0) - body.current.rotation.x) * blend;
    }

    const armTarget = pose === "jump" ? 1.05 : pose === "slide" ? -0.15 : swing;
    if (leftArm.current) {
      leftArm.current.rotation.x += (armTarget - leftArm.current.rotation.x) * blend;
      leftArm.current.rotation.z += ((pose === "jump" ? 0.3 : 0.12) - leftArm.current.rotation.z) * blend;
    }
    if (rightArm.current) {
      rightArm.current.rotation.x += ((pose === "jump" ? 1.05 : pose === "slide" ? -0.15 : -swing) - rightArm.current.rotation.x) * blend;
      rightArm.current.rotation.z += ((pose === "jump" ? -0.3 : -0.12) - rightArm.current.rotation.z) * blend;
    }
    if (leftLeg.current) {
      leftLeg.current.rotation.x += ((pose === "jump" ? -0.42 : pose === "slide" ? -0.5 : swing) - leftLeg.current.rotation.x) * blend;
    }
    if (rightLeg.current) {
      rightLeg.current.rotation.x += ((pose === "jump" ? 0.38 : pose === "slide" ? -0.5 : -swing) - rightLeg.current.rotation.x) * blend;
    }
  });

  return (
    <group ref={root} position={[(lane - 1) * 3, onTrainRoof ? 1.25 : 0, 2.5]}>
      <group ref={body}>
        {/* Legs: articulated at the hips, with bright, chunky trainers. */}
        <group ref={leftLeg} position={[-0.21, 0.93, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.145, 0.42, 4, 8]} />
            <meshStandardMaterial color={character.shortsColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.68, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.3, 4, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.86, 0.045]} castShadow>
            <boxGeometry args={[0.27, 0.16, 0.43]} />
            <meshStandardMaterial color={character.shoeColor} roughness={0.56} />
          </mesh>
          <mesh position={[0, -0.945, 0.07]} castShadow>
            <boxGeometry args={[0.28, 0.055, 0.45]} />
            <meshStandardMaterial color={soleColor} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.855, 0.263]}>
            <boxGeometry args={[0.16, 0.035, 0.014]} />
            <meshStandardMaterial color={character.trimColor} />
          </mesh>
        </group>
        <group ref={rightLeg} position={[0.21, 0.93, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.145, 0.42, 4, 8]} />
            <meshStandardMaterial color={character.shortsColor} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.68, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.3, 4, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.86, 0.045]} castShadow>
            <boxGeometry args={[0.27, 0.16, 0.43]} />
            <meshStandardMaterial color={character.shoeColor} roughness={0.56} />
          </mesh>
          <mesh position={[0, -0.945, 0.07]} castShadow>
            <boxGeometry args={[0.28, 0.055, 0.45]} />
            <meshStandardMaterial color={soleColor} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.855, 0.263]}>
            <boxGeometry args={[0.16, 0.035, 0.014]} />
            <meshStandardMaterial color={character.trimColor} />
          </mesh>
        </group>

        {/* Sleeves and swinging arms sit behind the torso, visible at either side. */}
        <group ref={leftArm} position={[-0.46, 1.82, 0]}>
          <mesh position={[-0.015, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.145, 0.34, 4, 8]} />
            <meshStandardMaterial color={character.outfitColor} roughness={0.72} />
          </mesh>
          <mesh position={[-0.02, -0.54, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.28, 4, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
          <mesh position={[-0.02, -0.73, 0.01]} castShadow>
            <sphereGeometry args={[0.115, 10, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
        </group>
        <group ref={rightArm} position={[0.46, 1.82, 0]}>
          <mesh position={[0.015, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.145, 0.34, 4, 8]} />
            <meshStandardMaterial color={character.outfitColor} roughness={0.72} />
          </mesh>
          <mesh position={[0.02, -0.54, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.28, 4, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
          <mesh position={[0.02, -0.73, 0.01]} castShadow>
            <sphereGeometry args={[0.115, 10, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.9} />
          </mesh>
        </group>

        {/* Bright hooded jacket with a raised hood and tailored back panels. */}
        <mesh position={[0, 1.39, 0]} castShadow>
          <capsuleGeometry args={[0.39, 0.52, 5, 10]} />
          <meshStandardMaterial color={character.outfitColor} roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.91, 0.13]} castShadow>
          <sphereGeometry args={[0.27, 12, 10]} />
          <meshStandardMaterial color={character.accentColor} roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.08, 0.005]}>
          <boxGeometry args={[0.58, 0.09, 0.39]} />
          <meshStandardMaterial color={character.shortsColor} roughness={0.85} />
        </mesh>
        {/* Jacket center seam and two reflective back stripes. */}
        <mesh position={[0, 1.43, 0.359]}>
          <boxGeometry args={[0.035, 0.62, 0.018]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.5} />
        </mesh>
        <mesh position={[-0.27, 1.45, 0.275]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[0.035, 0.5, 0.025]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.45} />
        </mesh>
        <mesh position={[0.27, 1.45, 0.275]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[0.035, 0.5, 0.025]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.45} />
        </mesh>

        {/* Compact rounded backpack, straps and a bright utility pocket. */}
        <mesh position={[0, 1.43, 0.42]} castShadow>
          <boxGeometry args={[0.52, 0.67, 0.28]} />
          <meshStandardMaterial color={character.accentColor} roughness={0.84} />
        </mesh>
        <mesh position={[0, 1.25, 0.572]}>
          <boxGeometry args={[0.34, 0.21, 0.035]} />
          <meshStandardMaterial color={character.outfitColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.25, 0.596]}>
          <boxGeometry args={[0.18, 0.035, 0.015]} />
          <meshStandardMaterial color={character.trimColor} metalness={0.15} roughness={0.45} />
        </mesh>
        <mesh position={[-0.255, 1.52, 0.3]} rotation={[0, 0, -0.11]}>
          <boxGeometry args={[0.075, 0.65, 0.055]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.255, 1.52, 0.3]} rotation={[0, 0, 0.11]}>
          <boxGeometry args={[0.075, 0.65, 0.055]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.65} />
        </mesh>

        {/* Neck, ears and a simple cap viewed from behind. */}
        <mesh position={[0, 2.02, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.2, 10]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        <mesh position={[-0.32, 2.27, 0]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        <mesh position={[0.32, 2.27, 0]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.29, 0]} castShadow>
          <sphereGeometry args={[0.34, 14, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.88} />
        </mesh>
        <mesh position={[0, 2.51, 0]} castShadow>
          <sphereGeometry args={[0.355, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.57]} />
          <meshStandardMaterial color={character.capColor} roughness={0.66} />
        </mesh>
        <mesh position={[0, 2.49, 0.13]}>
          <boxGeometry args={[0.48, 0.055, 0.035]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.55, 0.012]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color={character.trimColor} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
