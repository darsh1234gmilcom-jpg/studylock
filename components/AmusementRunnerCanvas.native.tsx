/* eslint-disable react/no-unknown-property */
import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { NativeSyntheticEvent, NativeTouchEvent } from "react-native";
import { Canvas } from "@react-three/fiber/native";
import type { RunnerCharacter } from "../lib/charactersShop";
import { Runner3DEnvironment } from "./game/Runner3DEnvironment";
import { RunnerAvatar3D } from "./game/RunnerAvatar3D";

export type LaneIndex = 0 | 1 | 2;
export type RunnerPose = "run" | "jump" | "slide";
export type ObstacleKind = "barrier" | "gate" | "coin" | "key" | "train" | "stairs";

export interface TrackObstacle {
  id: string;
  lane: LaneIndex;
  y: number;
  kind: ObstacleKind;
}

interface AmusementRunnerCanvasProps {
  isRunning: boolean;
  character: RunnerCharacter;
  onCollectPoints: (pts: number) => void;
  onCollectKey: (keys: number) => void;
  onPlayerCrash: () => void;
}

const LANE_COUNT = 3;
const TICK_MS = 50;
const OBSTACLE_SPEED = 0.019;
const PASS_DEPTH = 0.91;

export const AmusementRunnerCanvas: React.FC<AmusementRunnerCanvasProps> = ({
  isRunning,
  character,
  onCollectPoints,
  onCollectKey,
  onPlayerCrash,
}) => {
  const [lane, setLane] = useState<LaneIndex>(1);
  const [pose, setPose] = useState<RunnerPose>("run");
  const [onTrainRoof, setOnTrainRoof] = useState(false);
  const [obstacles, setObstacles] = useState<TrackObstacle[]>([]);
  const laneRef = useRef<LaneIndex>(1);
  const poseRef = useRef<RunnerPose>("run");
  const roofRef = useRef(false);
  const roofHoldTicksRef = useRef(0);
  const obstacleRef = useRef<TrackObstacle[]>([]);
  const crashHandledRef = useRef(false);
  const actionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureStartRef = useRef<{ x: number; y: number } | null>(null);

  const changeLane = useCallback((delta: -1 | 1) => {
    setLane((current) => {
      const next = Math.max(0, Math.min(LANE_COUNT - 1, current + delta)) as LaneIndex;
      laneRef.current = next;
      return next;
    });
  }, []);

  const setActionPose = useCallback((next: RunnerPose) => {
    poseRef.current = next;
    setPose(next);
  }, []);

  const triggerAction = useCallback((nextPose: "jump" | "slide") => {
    if (poseRef.current !== "run") return;
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
    if (nextPose === "slide" && roofRef.current) {
      roofRef.current = false;
      setOnTrainRoof(false);
      roofHoldTicksRef.current = 0;
    }
    setActionPose(nextPose);
    actionTimeoutRef.current = setTimeout(() => {
      setActionPose("run");
      actionTimeoutRef.current = null;
    }, nextPose === "jump" ? 620 : 520);
  }, [setActionPose]);

  const handleTouchStart = useCallback((event: NativeSyntheticEvent<NativeTouchEvent>) => {
    const { pageX, pageY } = event.nativeEvent;
    gestureStartRef.current = { x: pageX, y: pageY };
  }, []);

  const handleTouchEnd = useCallback((event: NativeSyntheticEvent<NativeTouchEvent>) => {
    const start = gestureStartRef.current;
    gestureStartRef.current = null;
    if (!start || !isRunning) return;

    const dx = event.nativeEvent.pageX - start.x;
    const dy = event.nativeEvent.pageY - start.y;
    const threshold = 24;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
      changeLane(dx > 0 ? 1 : -1);
    } else if (dy < -threshold) {
      triggerAction("jump");
    } else if (dy > threshold) {
      triggerAction("slide");
    }
  }, [changeLane, isRunning, triggerAction]);

  useEffect(() => {
    if (!isRunning) return;
    let spawnCounter = 0;
    const interval = setInterval(() => {
      spawnCounter += 1;
      const next: TrackObstacle[] = [];
      let stayedOnTrain = false;

      for (const item of obstacleRef.current) {
        const nextY = item.y + OBSTACLE_SPEED;
        const sameLane = item.lane === laneRef.current;
        const entersPlayerZone = nextY >= PASS_DEPTH && item.y < PASS_DEPTH;

        if (item.kind === "train" && sameLane && nextY > 0.72 && nextY < 1.04 && roofRef.current) {
          stayedOnTrain = true;
        }

        if (entersPlayerZone && sameLane) {
          if (item.kind === "coin") {
            onCollectPoints(50);
            continue;
          }
          if (item.kind === "key") {
            onCollectKey(1);
            continue;
          }
          if (item.kind === "stairs") {
            roofRef.current = true;
            setOnTrainRoof(true);
            roofHoldTicksRef.current = 45;
            continue;
          }
          if (item.kind === "train") {
            if (roofRef.current || poseRef.current === "jump") {
              roofRef.current = true;
              setOnTrainRoof(true);
              roofHoldTicksRef.current = 45;
              stayedOnTrain = true;
            } else if (!crashHandledRef.current) {
              crashHandledRef.current = true;
              onPlayerCrash();
              continue;
            }
          } else if (item.kind === "gate" && poseRef.current !== "slide" && !roofRef.current) {
            if (!crashHandledRef.current) {
              crashHandledRef.current = true;
              onPlayerCrash();
              continue;
            }
          } else if (item.kind === "barrier" && poseRef.current !== "jump" && !roofRef.current) {
            if (!crashHandledRef.current) {
              crashHandledRef.current = true;
              onPlayerCrash();
              continue;
            }
          }
          continue;
        }

        if (nextY <= 1.16) next.push({ ...item, y: nextY });
      }

      if (stayedOnTrain) {
        roofHoldTicksRef.current = Math.max(roofHoldTicksRef.current, 8);
      } else if (roofRef.current) {
        roofHoldTicksRef.current -= 1;
        if (roofHoldTicksRef.current <= 0) {
          roofRef.current = false;
          setOnTrainRoof(false);
        }
      }

      if (spawnCounter % 16 === 0) {
        const randomLane = Math.floor(Math.random() * LANE_COUNT) as LaneIndex;
        const roll = Math.random();
        const kind: ObstacleKind =
          roll < 0.12 ? "key" :
          roll < 0.34 ? "coin" :
          roll < 0.48 ? "stairs" :
          roll < 0.68 ? "train" :
          roll < 0.83 ? "gate" : "barrier";
        next.push({
          id: `runner-${Date.now()}-${spawnCounter}`,
          lane: randomLane,
          y: 0.02,
          kind,
        });

        if (kind === "coin") {
          for (let coin = 1; coin <= 4; coin += 1) {
            next.push({
              id: `coin-${Date.now()}-${spawnCounter}-${coin}`,
              lane: randomLane,
              y: -coin * OBSTACLE_SPEED * 2.5,
              kind: "coin",
            });
          }
        }
      }

      obstacleRef.current = next;
      setObstacles(next);
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [isRunning, onCollectKey, onCollectPoints, onPlayerCrash]);

  useEffect(() => {
    if (isRunning) crashHandledRef.current = false;
  }, [isRunning]);

  useEffect(() => {
    roofRef.current = onTrainRoof;
  }, [onTrainRoof]);

  useEffect(() => () => {
    if (actionTimeoutRef.current) clearTimeout(actionTimeoutRef.current);
  }, []);

  return (
    <View
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      accessible
      accessibilityLabel="مسارات قطارات ثلاثية الأبعاد؛ اسحب يميناً أو يساراً، لأعلى للقفز، ولأسفل للانزلاق"
      style={styles.container}
    >
      <Canvas
        camera={{ position: [0, 6.3, 11.5], fov: 48, near: 0.1, far: 150 }}
        shadows
        style={styles.canvas}
      >
        <color attach="background" args={["#75d7ec"]} />
        <fog attach="fog" args={["#b3e8e8", 30, 88]} />
        <ambientLight intensity={1.15} />
        <hemisphereLight args={["#e8f8ff", "#6d5260", 1.1]} />
        <directionalLight
          castShadow
          position={[-8, 15, 9]}
          intensity={2.2}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <Suspense fallback={null}>
          <Runner3DEnvironment obstacles={obstacles} />
          <RunnerAvatar3D
            character={character}
            lane={lane}
            pose={pose}
            isRunning={isRunning}
            onTrainRoof={onTrainRoof}
          />
        </Suspense>
      </Canvas>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#75d7ec",
  },
  canvas: {
    flex: 1,
  },
});
