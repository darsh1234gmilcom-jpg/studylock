import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import type { RunnerCharacter } from "../lib/charactersShop";
import { CartoonRunnerArt } from "./game/CartoonRunnerArt";

export type LaneIndex = 0 | 1 | 2;

export interface TrackObstacle {
  id: string;
  lane: LaneIndex;
  y: number; // 0 = بعيد في المسار، 1 = عند اللاعب
  kind: "barrier" | "gate" | "coin" | "key" | "train" | "stairs";
}

interface AmusementRunnerCanvasProps {
  isRunning: boolean;
  character: RunnerCharacter;
  onCollectPoints: (pts: number) => void;
  onCollectKey: (keys: number) => void;
  onPlayerCrash: () => void;
}

const LANE_COUNT = 3;
const TRACK_HEIGHT = 310;

export const AmusementRunnerCanvas: React.FC<AmusementRunnerCanvasProps> = ({
  isRunning,
  character,
  onCollectPoints,
  onCollectKey,
  onPlayerCrash,
}) => {
  const screenWidth = Dimensions.get("window").width;
  const trackWidth = Math.min(screenWidth - 24, 420);
  const laneWidth = trackWidth / LANE_COUNT;

  const [lane, setLane] = useState<LaneIndex>(1);
  const [actionPose, setActionPose] = useState<"run" | "jump" | "slide">("run");
  const [onTrainRoof, setOnTrainRoof] = useState<boolean>(false);
  const [obstacles, setObstacles] = useState<TrackObstacle[]>([]);
  const laneRef = useRef<LaneIndex>(1);
  const poseRef = useRef<"run" | "jump" | "slide">("run");
  const trainRoofRef = useRef(false);

  const [limbSwing] = useState(() => new Animated.Value(0));
  const [jumpHeight] = useState(() => new Animated.Value(0));
  const [slideScale] = useState(() => new Animated.Value(1));
  const [slideOffset] = useState(() => new Animated.Value(0));
  const [laneTranslation] = useState(() => new Animated.Value(0));
  const [parkScroll] = useState(() => new Animated.Value(0));
  const [runBob] = useState(() => new Animated.Value(0));

  const setPose = useCallback((pose: "run" | "jump" | "slide") => {
    setActionPose(pose);
  }, []);

  const setTrainRoof = useCallback((onRoof: boolean) => {
    setOnTrainRoof(onRoof);
  }, []);

  useEffect(() => {
    laneRef.current = lane;
    poseRef.current = actionPose;
    trainRoofRef.current = onTrainRoof;
  }, [actionPose, lane, onTrainRoof]);

  useEffect(() => {
    Animated.spring(laneTranslation, {
      toValue: (lane - 1) * laneWidth,
      speed: 30,
      bounciness: 3,
      useNativeDriver: true,
    }).start();
  }, [lane, laneTranslation, laneWidth]);

  useEffect(() => {
    if (!isRunning) {
      limbSwing.stopAnimation();
      parkScroll.stopAnimation();
      runBob.stopAnimation();
      return;
    }

    const swingLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(limbSwing, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(limbSwing, {
          toValue: -1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]),
    );
    const scrollLoop = Animated.loop(
      Animated.timing(parkScroll, {
        toValue: 1,
        duration: 6_000,
        useNativeDriver: true,
      }),
    );
    const bounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(runBob, {
          toValue: -4,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(runBob, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]),
    );

    swingLoop.start();
    scrollLoop.start();
    bounceLoop.start();
    return () => {
      swingLoop.stop();
      scrollLoop.stop();
      bounceLoop.stop();
    };
  }, [isRunning, limbSwing, parkScroll, runBob]);

  const moveLane = useCallback((delta: -1 | 1) => {
    setLane((currentLane) =>
      Math.max(0, Math.min(LANE_COUNT - 1, currentLane + delta)) as LaneIndex,
    );
  }, []);

  const triggerJump = useCallback(() => {
    if (actionPose !== "run") return;
    setPose("jump");
    const isOnRoof = onTrainRoof;
    Animated.sequence([
      Animated.timing(jumpHeight, {
        toValue: isOnRoof ? -78 : -58,
        duration: 155,
        useNativeDriver: true,
      }),
      Animated.timing(jumpHeight, {
        toValue: isOnRoof ? -24 : 0,
        duration: 255,
        useNativeDriver: true,
      }),
    ]).start(() => setPose("run"));
  }, [actionPose, jumpHeight, onTrainRoof, setPose]);

  const triggerSlide = useCallback(() => {
    if (actionPose !== "run") return;
    if (onTrainRoof) setTrainRoof(false);
    setPose("slide");
    Animated.sequence([
      Animated.timing(slideOffset, {
        toValue: 22,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideScale, {
        toValue: 0.58,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.delay(210),
      Animated.timing(slideScale, {
        toValue: 1,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(slideOffset, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start(() => setPose("run"));
  }, [actionPose, onTrainRoof, setPose, setTrainRoof, slideOffset, slideScale]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.max(Math.abs(gestureState.dx), Math.abs(gestureState.dy)) > 9,
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, gestureState) => {
          const { dx, dy } = gestureState;
          const threshold = 24;
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
            moveLane(dx > 0 ? 1 : -1);
          } else if (dy < -threshold) {
            triggerJump();
          } else if (dy > threshold) {
            triggerSlide();
          }
        },
      }),
    [moveLane, triggerJump, triggerSlide],
  );

  useEffect(() => {
    if (!isRunning) return;

    let spawnCounter = 0;
    const tick = setInterval(() => {
      spawnCounter += 1;
      setObstacles((previous) => {
        const nextList: TrackObstacle[] = [];
        let stillOverTrain = false;

        for (const item of previous) {
          const speed = item.kind === "train" ? 0.042 : 0.055;
          const nextY = item.y + speed;
          const inPlayerZone = nextY >= 0.76 && nextY <= 0.98;
          const sameLane = item.lane === laneRef.current;

          if (item.kind === "train" && sameLane && nextY >= 0.68 && nextY <= 1.04) {
            stillOverTrain = true;
          }

          if (inPlayerZone && sameLane) {
            if (item.kind === "coin") {
              onCollectPoints(50);
              continue;
            }
            if (item.kind === "key") {
              onCollectKey(1);
              continue;
            }
            if (item.kind === "stairs") {
              setTrainRoof(true);
              stillOverTrain = true;
              continue;
            }
            if (item.kind === "gate") {
              if (poseRef.current !== "slide") {
                onPlayerCrash();
                return [];
              }
              continue;
            }
            if (item.kind === "train") {
              if (trainRoofRef.current || poseRef.current === "jump") {
                setTrainRoof(true);
                stillOverTrain = true;
              } else {
                onPlayerCrash();
                return [];
              }
            }
            if (
              item.kind === "barrier" &&
              !trainRoofRef.current &&
              poseRef.current !== "jump"
            ) {
              onPlayerCrash();
              return [];
            }
          }

          if (nextY < 1.1) nextList.push({ ...item, y: nextY });
        }

        if (trainRoofRef.current && !stillOverTrain) setTrainRoof(false);

        if (spawnCounter % 15 === 0) {
          const randomLane = Math.floor(Math.random() * LANE_COUNT) as LaneIndex;
          const roll = Math.random();
          let kind: TrackObstacle["kind"] = "coin";
          if (roll < 0.15) kind = "key";
          else if (roll < 0.31) kind = "stairs";
          else if (roll < 0.52) kind = "train";
          else if (roll < 0.63) kind = "gate";
          else if (roll < 0.76) kind = "barrier";

          nextList.push({
            id: `obs-${Date.now()}-${spawnCounter}`,
            lane: randomLane,
            y: 0.04,
            kind,
          });
        }

        return nextList;
      });
    }, 50);

    return () => clearInterval(tick);
  }, [isRunning, onCollectKey, onCollectPoints, onPlayerCrash, setTrainRoof]);

  const ferrisSpin = parkScroll.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const playerLift = Animated.add(jumpHeight, runBob);
  const playerVerticalOffset = Animated.add(playerLift, slideOffset);
  const runnerWidth = Math.min(88, laneWidth * 0.7);
  const runnerLeft = laneWidth + laneWidth / 2 - runnerWidth / 2;
  const roofLift = onTrainRoof ? -24 : 0;

  return (
    <View style={styles.container}>
      <View style={styles.fairgroundSky}>
        <Animated.View style={[styles.ferrisWheel, { transform: [{ rotate: ferrisSpin }] }]}>
          <View style={styles.ferrisSpokeH} />
          <View style={styles.ferrisSpokeV} />
          <View style={styles.ferrisHub} />
        </Animated.View>
        <Text style={styles.skyBalloonLeft}>🎈</Text>
        <Text style={styles.skyBalloonRight}>🎈</Text>
        <View style={styles.skyCopy}>
          <Text style={styles.fairTitle}>ملاهي Mo7dy</Text>
          <Text style={styles.fairSubtitle}>
            {onTrainRoof
              ? "على سطح القطار! اسحب لأعلى للقفز"
              : "اسحب ↔ للتبديل · ↑ للقفز · ↓ للانزلاق"}
          </Text>
        </View>
        <Text style={styles.skyStar}>✦</Text>
      </View>

      <View {...panResponder.panHandlers} style={[styles.track, { width: trackWidth, height: TRACK_HEIGHT }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 420 310"
          preserveAspectRatio="none"
          style={styles.trackArtwork}
        >
          <Defs>
            <LinearGradient id="parkGrass" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#47B86A" />
              <Stop offset="100%" stopColor="#19764E" />
            </LinearGradient>
            <LinearGradient id="parkRoad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#3655A0" />
              <Stop offset="100%" stopColor="#27356F" />
            </LinearGradient>
          </Defs>
          <Rect width="420" height="310" fill="url(#parkGrass)" />
          <Path d="M42 0 H378 L420 310 H0 Z" fill="url(#parkRoad)" />
          <Path d="M42 0 L0 310 M378 0 L420 310" stroke="#FFE27A" strokeWidth="8" opacity="0.9" />
          <Path d="M140 0 L108 310 M280 0 L312 310" stroke="#E9F7FF" strokeWidth="3" strokeDasharray="15 17" opacity="0.9" />
          <Path d="M34 10 L8 290 M386 10 L412 290" stroke="#EF6C70" strokeWidth="4" strokeDasharray="9 9" />
          <Path d="M66 0 L30 310 M354 0 L390 310" stroke="#66E0D2" strokeWidth="2" opacity="0.65" />
          <Circle cx="18" cy="35" r="5" fill="#FFE27A" />
          <Circle cx="402" cy="77" r="5" fill="#F58BCA" />
          <Circle cx="14" cy="196" r="4" fill="#A7E66D" />
          <Circle cx="407" cy="255" r="4" fill="#FFE27A" />
          <Path d="M0 290 H420 V310 H0Z" fill="#102758" opacity="0.5" />
        </Svg>

        <View pointerEvents="none" style={styles.trackLabel}>
          <Text style={styles.trackLabelText}>ممرّات المغامرة</Text>
        </View>

        {obstacles.map((obstacle) => {
          const itemWidth = obstacle.kind === "train" ? laneWidth - 12 : obstacle.kind === "stairs" ? 54 : 46;
          const itemHeight = obstacle.kind === "train" ? 66 : obstacle.kind === "stairs" ? 46 : 42;
          const itemLeft = obstacle.lane * laneWidth + (laneWidth - itemWidth) / 2;
          const itemTop = obstacle.y * 236;

          return (
            <View
              key={obstacle.id}
              style={[
                styles.obstacleItem,
                { left: itemLeft, top: itemTop, width: itemWidth, height: itemHeight },
                obstacle.kind === "train"
                  ? styles.trainBox
                  : obstacle.kind === "stairs"
                    ? styles.stairsBox
                    : obstacle.kind === "gate"
                      ? styles.gateBox
                    : obstacle.kind === "barrier"
                      ? styles.barrierBox
                      : obstacle.kind === "key"
                        ? styles.keyBox
                        : styles.coinBox,
              ]}
            >
              {obstacle.kind === "train" ? (
                <>
                  <View style={styles.trainWindows}>
                    <View style={styles.trainWindow} />
                    <View style={styles.trainWindow} />
                    <View style={styles.trainWindow} />
                  </View>
                  <Text style={styles.trainIcon}>🚂</Text>
                  <Text style={styles.obstacleText}>قطار</Text>
                </>
              ) : obstacle.kind === "stairs" ? (
                <>
                  <View style={styles.stairSteps}>
                    <View style={[styles.stairStep, styles.stairStepOne]} />
                    <View style={[styles.stairStep, styles.stairStepTwo]} />
                    <View style={[styles.stairStep, styles.stairStepThree]} />
                  </View>
                  <Text style={styles.obstacleText}>اصعد</Text>
                </>
              ) : obstacle.kind === "barrier" ? (
                <>
                  <Text style={styles.obstacleGlyph}>⚠️</Text>
                  <Text style={styles.obstacleText}>اقفز</Text>
                </>
              ) : obstacle.kind === "gate" ? (
                <>
                  <Text style={styles.obstacleGlyph}>🚧</Text>
                  <Text style={styles.obstacleText}>انزلق</Text>
                </>
              ) : obstacle.kind === "key" ? (
                <>
                  <Text style={styles.obstacleGlyph}>🗝️</Text>
                  <Text style={styles.obstacleText}>مفتاح</Text>
                </>
              ) : (
                <Text style={styles.coinGlyph}>🪙</Text>
              )}
            </View>
          );
        })}

        <Animated.View
          style={[
            styles.runnerWrapper,
            {
              left: runnerLeft,
              bottom: 10 - roofLift,
              width: runnerWidth,
              transform: [
                { translateX: laneTranslation },
                { translateY: playerVerticalOffset },
                { scaleY: slideScale },
              ],
            },
          ]}
        >
          <View style={styles.runnerAura} />
          <CartoonRunnerArt character={character} size={runnerWidth} />
        </Animated.View>

        <View style={styles.laneDots} pointerEvents="none">
          {[0, 1, 2].map((dot) => (
            <View key={dot} style={[styles.laneDot, lane === dot && styles.laneDotActive]} />
          ))}
        </View>
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", width: "100%" },
  fairgroundSky: {
    width: "100%",
    height: 68,
    backgroundColor: "#79D9F2",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderBottomWidth: 3,
    borderBottomColor: "#F6C44F",
  },
  ferrisWheel: {
    position: "absolute",
    left: 19,
    top: 7,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: "#E94891",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#B7F0FF55",
  },
  ferrisSpokeH: { position: "absolute", width: 46, height: 3, backgroundColor: "#F872B0" },
  ferrisSpokeV: { position: "absolute", width: 3, height: 46, backgroundColor: "#F872B0" },
  ferrisHub: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#FFE37B", borderWidth: 2, borderColor: "#E94891" },
  skyCopy: { alignItems: "center", marginLeft: 36 },
  fairTitle: { fontSize: 15, fontWeight: "900", color: "#18325D" },
  fairSubtitle: { fontSize: 10, fontWeight: "800", color: "#235989", marginTop: 2 },
  skyBalloonLeft: { position: "absolute", right: 22, top: 8, fontSize: 25 },
  skyBalloonRight: { position: "absolute", right: 52, top: 27, fontSize: 17 },
  skyStar: { position: "absolute", left: 87, top: 8, color: "#FFFFFF", fontSize: 16 },
  track: {
    backgroundColor: "#2D4A8E",
    borderBottomLeftRadius: 19,
    borderBottomRightRadius: 19,
    position: "relative",
    overflow: "hidden",
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: "#F6C44F",
  },
  trackArtwork: { position: "absolute", left: 0, top: 0 },
  trackLabel: {
    position: "absolute",
    top: 8,
    alignSelf: "center",
    backgroundColor: "#132951CC",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    zIndex: 2,
  },
  trackLabelText: { color: "#FFF4C4", fontSize: 9, fontWeight: "900" },
  obstacleItem: {
    position: "absolute",
    zIndex: 3,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    padding: 3,
    borderWidth: 2,
    shadowColor: "#10213F",
    shadowOpacity: 0.32,
    shadowRadius: 5,
    elevation: 5,
  },
  trainBox: { backgroundColor: "#8D42B8", borderColor: "#F6C6FF", borderRadius: 12 },
  trainWindows: { flexDirection: "row", gap: 3, position: "absolute", top: 5 },
  trainWindow: { width: 9, height: 8, borderRadius: 3, backgroundColor: "#9FEAFF", borderWidth: 1, borderColor: "#FFFFFF" },
  trainIcon: { fontSize: 28, lineHeight: 33, marginTop: 7 },
  stairsBox: { backgroundColor: "#148BB3", borderColor: "#B7F5FF" },
  gateBox: { backgroundColor: "#D68D32", borderColor: "#FFE79A" },
  stairSteps: { width: 38, height: 27, justifyContent: "flex-end" },
  stairStep: { position: "absolute", height: 6, borderRadius: 2, backgroundColor: "#FFD568", borderWidth: 1, borderColor: "#FFF2C3" },
  stairStepOne: { width: 17, left: 0, bottom: 0 },
  stairStepTwo: { width: 26, left: 5, bottom: 7 },
  stairStepThree: { width: 35, left: 10, bottom: 14 },
  barrierBox: { backgroundColor: "#E45650", borderColor: "#FFDC68" },
  keyBox: { backgroundColor: "#17A978", borderColor: "#B6F6CB" },
  coinBox: { backgroundColor: "#F4C54F", borderColor: "#FFF4BF", width: 40, height: 40 },
  obstacleGlyph: { fontSize: 21, lineHeight: 24 },
  coinGlyph: { fontSize: 24 },
  obstacleText: { color: "#FFFFFF", fontSize: 9, fontWeight: "900", textAlign: "center" },
  runnerWrapper: {
    position: "absolute",
    zIndex: 5,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  runnerAura: {
    position: "absolute",
    width: "96%",
    height: "68%",
    bottom: 7,
    borderRadius: 50,
    backgroundColor: "#FFDA6430",
    borderWidth: 1,
    borderColor: "#FFF3A766",
  },
  laneDots: {
    position: "absolute",
    bottom: 8,
    alignSelf: "center",
    flexDirection: "row",
    gap: 7,
    zIndex: 7,
    backgroundColor: "#10244ACC",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  laneDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#C5EAF588" },
  laneDotActive: { width: 18, backgroundColor: "#FFD96A" },
});
