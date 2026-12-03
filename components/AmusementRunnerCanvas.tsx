import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  type LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from "react-native-svg";
import type { RunnerCharacter } from "../lib/charactersShop";
import { RunnerBackArt } from "./game/RunnerBackArt";

export type LaneIndex = 0 | 1 | 2;

export interface TrackObstacle {
  id: string;
  lane: LaneIndex;
  y: number; // 0 = بعيد عند الأفق، 1 = قريب من اللاعب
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
const HORIZON_Y = 218;
const TRACK_TIES = Array.from({ length: 15 }, (_, index) => {
  const progress = (index + 1) / 15;
  const eased = progress * progress;
  const y = HORIZON_Y + eased * (900 - HORIZON_Y);
  return {
    y,
    left: 163 - eased * 163,
    right: 257 + eased * 163,
    width: 1.2 + eased * 5.2,
  };
});

const laneCenterAtDepth = (lane: LaneIndex, depth: number, width: number) => {
  const farCenter = width * (0.4167 + lane * 0.0833);
  const nearCenter = width * ((lane + 0.5) / LANE_COUNT);
  return farCenter + (nearCenter - farCenter) * depth;
};

export const AmusementRunnerCanvas: React.FC<AmusementRunnerCanvasProps> = ({
  isRunning,
  character,
  onCollectPoints,
  onCollectKey,
  onPlayerCrash,
}) => {
  const initialWindow = Dimensions.get("window");
  const [sceneSize, setSceneSize] = useState({
    width: initialWindow.width,
    height: initialWindow.height,
  });
  const laneWidth = sceneSize.width / LANE_COUNT;

  const [lane, setLane] = useState<LaneIndex>(1);
  const [actionPose, setActionPose] = useState<"run" | "jump" | "slide">("run");
  const [onTrainRoof, setOnTrainRoof] = useState(false);
  const [obstacles, setObstacles] = useState<TrackObstacle[]>([]);
  const laneRef = useRef<LaneIndex>(1);
  const poseRef = useRef<"run" | "jump" | "slide">("run");
  const trainRoofRef = useRef(false);
  const trainRoofHoldTicksRef = useRef(0);

  const [limbSwing] = useState(() => new Animated.Value(0));
  const [jumpHeight] = useState(() => new Animated.Value(0));
  const [slideScale] = useState(() => new Animated.Value(1));
  const [slideOffset] = useState(() => new Animated.Value(0));
  const [laneTranslation] = useState(() => new Animated.Value(0));
  const [worldMotion] = useState(() => new Animated.Value(0));
  const [runBob] = useState(() => new Animated.Value(0));

  const setPose = useCallback((pose: "run" | "jump" | "slide") => {
    setActionPose(pose);
  }, []);

  const setTrainRoof = useCallback((onRoof: boolean) => {
    setOnTrainRoof(onRoof);
  }, []);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    setSceneSize((previous) =>
      previous.width === width && previous.height === height
        ? previous
        : { width, height },
    );
  }, []);

  useEffect(() => {
    laneRef.current = lane;
    poseRef.current = actionPose;
    trainRoofRef.current = onTrainRoof;
  }, [actionPose, lane, onTrainRoof]);

  useEffect(() => {
    Animated.spring(laneTranslation, {
      toValue: (lane - 1) * laneWidth,
      speed: 32,
      bounciness: 2,
      useNativeDriver: true,
    }).start();
  }, [lane, laneTranslation, laneWidth]);

  useEffect(() => {
    if (!isRunning) {
      limbSwing.stopAnimation();
      worldMotion.stopAnimation();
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
    const sceneryLoop = Animated.loop(
      Animated.timing(worldMotion, {
        toValue: 1,
        duration: 4_400,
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
    sceneryLoop.start();
    bounceLoop.start();
    return () => {
      swingLoop.stop();
      sceneryLoop.stop();
      bounceLoop.stop();
    };
  }, [isRunning, limbSwing, runBob, worldMotion]);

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
          if (!isRunning) return;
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
    [isRunning, moveLane, triggerJump, triggerSlide],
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
              trainRoofHoldTicksRef.current = 36;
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
                trainRoofHoldTicksRef.current = 36;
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

        if (stillOverTrain) {
          trainRoofHoldTicksRef.current = Math.max(trainRoofHoldTicksRef.current, 8);
        } else if (trainRoofRef.current) {
          if (trainRoofHoldTicksRef.current > 0) {
            trainRoofHoldTicksRef.current -= 1;
          } else {
            setTrainRoof(false);
          }
        }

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

  const playerLift = Animated.add(jumpHeight, runBob);
  const playerVerticalOffset = Animated.add(playerLift, slideOffset);
  const runnerWidth = Math.min(sceneSize.width * 0.39, 148);
  const runnerBottom = Math.max(12, sceneSize.height * 0.025) +
    (onTrainRoof ? Math.max(28, sceneSize.height * 0.045) : 0);
  const worldDriftY = worldMotion.interpolate({
    inputRange: [0, 1],
    outputRange: [-sceneSize.height * 0.06, sceneSize.height * 0.02],
  });
  const worldGlowOpacity = worldMotion.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.04, 0.18, 0.04],
  });
  const runnerTilt = limbSwing.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-1deg", "1deg"],
  });

  return (
    <View
      {...panResponder.panHandlers}
      accessible
      accessibilityLabel="مسار ملاهٍ بثلاث حارات؛ اسحب يميناً أو يساراً، لأعلى للقفز، ولأسفل للانزلاق"
      onLayout={handleLayout}
      style={styles.container}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 420 900"
        preserveAspectRatio="none"
        style={styles.sceneArtwork}
      >
        <Defs>
          <LinearGradient id="sceneSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#56D4ED" />
            <Stop offset="60%" stopColor="#A5EFF0" />
            <Stop offset="100%" stopColor="#FBD6AA" />
          </LinearGradient>
          <LinearGradient id="runwaySurface" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#6E6B76" />
            <Stop offset="100%" stopColor="#353946" />
          </LinearGradient>
          <LinearGradient id="buildingLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#F28C78" />
            <Stop offset="100%" stopColor="#C75264" />
          </LinearGradient>
          <LinearGradient id="buildingRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#F2B68C" />
            <Stop offset="100%" stopColor="#D86E5F" />
          </LinearGradient>
        </Defs>

        <Rect width="420" height="900" fill="url(#sceneSky)" />
        <Circle cx="332" cy="108" r="56" fill="#FFF4B9" opacity="0.34" />
        <Circle cx="332" cy="108" r="30" fill="#FFF9D6" opacity="0.54" />
        <Path d="M0 192 L60 163 L103 190 L158 151 L209 188 L267 153 L315 184 L374 149 L420 177 L420 264 L0 264Z" fill="#79BFC0" opacity="0.55" />
        <Path d="M0 211 L58 181 L110 212 L164 173 L212 207 L272 171 L327 207 L381 171 L420 193 L420 276 L0 276Z" fill="#E3B18A" opacity="0.68" />

        <Polygon points="0,165 78,172 101,375 0,470" fill="url(#buildingLeft)" />
        <Polygon points="0,159 82,163 83,190 0,191" fill="#F6C650" />
        <Polygon points="82,170 130,183 137,346 101,375" fill="#F4A45D" />
        <Polygon points="420,150 343,168 321,374 420,466" fill="url(#buildingRight)" />
        <Polygon points="420,149 346,165 340,190 420,183" fill="#B64097" />
        <Polygon points="340,171 293,183 281,343 321,374" fill="#CF685B" />

        <Rect x="15" y="230" width="28" height="66" rx="4" fill="#FFE99B" stroke="#9E4D54" strokeWidth="5" />
        <Rect x="20" y="236" width="8" height="54" fill="#8D5664" opacity="0.45" />
        <Rect x="31" y="236" width="8" height="54" fill="#8D5664" opacity="0.45" />
        <Rect x="371" y="228" width="27" height="67" rx="4" fill="#FFE7A0" stroke="#A44A64" strokeWidth="5" />
        <Rect x="376" y="235" width="8" height="54" fill="#82526B" opacity="0.48" />
        <Rect x="387" y="235" width="7" height="54" fill="#82526B" opacity="0.48" />
        <Path d="M109 221 L128 215 L129 269 L108 272Z" fill="#604A73" />
        <Path d="M294 219 L312 214 L309 270 L290 269Z" fill="#604A73" />
        <Path d="M114 230 L124 227 L124 250 L113 252Z M299 229 L307 227 L306 250 L297 251Z" fill="#8CE4E8" />

        <Path d="M-10 194 Q210 248 430 193" fill="none" stroke="#563B67" strokeWidth="4" />
        <Polygon points="22,202 52,208 36,243" fill="#F54991" />
        <Polygon points="74,214 101,218 88,250" fill="#FFD34C" />
        <Polygon points="128,222 157,226 142,255" fill="#64D7A3" />
        <Polygon points="185,227 213,229 199,261" fill="#F2546C" />
        <Polygon points="245,226 273,223 260,256" fill="#6757DA" />
        <Polygon points="304,218 334,214 319,248" fill="#EA4CB3" />
        <Polygon points="364,205 394,199 380,236" fill="#FFCB43" />

        <Path d="M0 248 L163 216 L257 216 L420 248 L420 900 L0 900Z" fill="#E8999A" />
        <Path d="M0 286 L158 225 L262 225 L420 286 L420 900 L0 900Z" fill="#704E59" opacity="0.45" />
        <Path d="M0 270 L163 218 L257 218 L420 270 L420 900 L0 900Z" fill="url(#runwaySurface)" />
        <Path d="M0 263 L163 218 L173 218 L24 900 L0 900Z" fill="#F5B77F" />
        <Path d="M420 263 L257 218 L247 218 L396 900 L420 900Z" fill="#F1B480" />

        <Path d="M163 218 L0 900 M181 218 L56 900 M199 218 L140 900" fill="none" stroke="#BCC4C8" strokeWidth="3" opacity="0.9" />
        <Path d="M221 218 L280 900 M239 218 L364 900 M257 218 L420 900" fill="none" stroke="#BCC4C8" strokeWidth="3" opacity="0.9" />
        <Path d="M164 218 L0 900 M181 218 L56 900 M199 218 L140 900 M221 218 L280 900 M239 218 L364 900 M256 218 L420 900" fill="none" stroke="#565761" strokeWidth="1" opacity="0.68" />
        <Path d="M197 218 L140 900 M223 218 L280 900" fill="none" stroke="#292E3A" strokeWidth="2" opacity="0.65" />
        {TRACK_TIES.map((tie, index) => (
          <Path
            key={`tie-${index}`}
            d={`M${tie.left} ${tie.y} L${tie.right} ${tie.y}`}
            fill="none"
            stroke="#9D7272"
            strokeWidth={tie.width}
            opacity="0.85"
          />
        ))}
        <Path d="M24 900 L164 218 M396 900 L256 218" fill="none" stroke="#FFD590" strokeWidth="5" opacity="0.85" />
        <Path d="M12 370 L63 354 M357 352 L408 371 M5 585 L112 560 M307 560 L414 584" stroke="#F8D4A5" strokeWidth="5" opacity="0.8" />

        <Polygon points="0,310 34,322 45,503 0,552" fill="#9B554F" />
        <Polygon points="420,300 385,314 373,506 420,553" fill="#8A4B5D" />
        <Rect x="8" y="387" width="22" height="36" rx="3" fill="#FFD996" stroke="#8C4554" strokeWidth="4" />
        <Rect x="390" y="381" width="21" height="38" rx="3" fill="#FFE3A2" stroke="#874A56" strokeWidth="4" />
        <Path d="M54 365 L69 369 L76 430 L59 426Z M350 363 L365 359 L359 426 L343 430Z" fill="#77D6DE" stroke="#743D5D" strokeWidth="3" />
        <Circle cx="51" cy="500" r="12" fill="#FFC84D" opacity="0.9" />
        <Circle cx="370" cy="500" r="12" fill="#F24F9A" opacity="0.85" />

        <Circle cx="87" cy="199" r="34" fill="#F38CB8" opacity="0.28" stroke="#CA478D" strokeWidth="4" />
        <Circle cx="87" cy="199" r="7" fill="#FFE784" />
        <Path d="M87 166 L87 232 M54 199 L120 199 M64 176 L110 222 M110 176 L64 222" stroke="#CA478D" strokeWidth="3" opacity="0.72" />
      </Svg>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.movingGlow,
          {
            opacity: worldGlowOpacity,
            transform: [{ translateY: worldDriftY }],
          },
        ]}
      />

      {obstacles.map((obstacle) => {
        const depth = Math.max(0, Math.min(1, obstacle.y));
        const centerX = laneCenterAtDepth(obstacle.lane, depth, sceneSize.width);
        const apparentLaneWidth = laneWidth * (0.085 + depth * 0.25);
        const centerY = sceneSize.height * (0.255 + depth * 0.5);
        const itemWidth =
          obstacle.kind === "train"
            ? apparentLaneWidth * 1.04
            : obstacle.kind === "stairs"
              ? apparentLaneWidth * 0.88
              : obstacle.kind === "gate"
                ? apparentLaneWidth * 0.9
                : obstacle.kind === "barrier"
                  ? apparentLaneWidth * 0.82
                  : Math.max(16, apparentLaneWidth * 0.3);
        const itemHeight =
          obstacle.kind === "train"
            ? sceneSize.height * (0.045 + depth * 0.105)
            : obstacle.kind === "stairs"
              ? sceneSize.height * (0.024 + depth * 0.055)
              : obstacle.kind === "gate"
                ? sceneSize.height * (0.018 + depth * 0.04)
                : obstacle.kind === "barrier"
                  ? sceneSize.height * (0.02 + depth * 0.042)
                  : obstacle.kind === "key"
                    ? Math.max(24, itemWidth * 0.75)
                    : Math.max(16, itemWidth * 0.66);
        const itemLeft = Math.max(
          0,
          Math.min(sceneSize.width - itemWidth, centerX - itemWidth / 2),
        );
        const itemTop = centerY - itemHeight / 2;

        return (
          <View
            key={obstacle.id}
            style={[
              styles.obstacleItem,
              {
                left: itemLeft,
                top: itemTop,
                width: itemWidth,
                height: itemHeight,
                zIndex: 2 + Math.round(depth * 10),
              },
            ]}
          >
            {obstacle.kind === "train" ? (
              <View style={styles.trainShell}>
                <View style={styles.trainRoof}>
                  <View style={styles.roofVent} />
                  <View style={styles.roofVent} />
                </View>
                <View style={styles.trainFront}>
                  <View style={styles.trainWindow} />
                  <View style={styles.trainWindow} />
                  <View style={styles.trainLamp} />
                </View>
                <View style={styles.trainBumper} />
              </View>
            ) : obstacle.kind === "stairs" ? (
              <View style={styles.stairsShell}>
                {[0, 1, 2, 3].map((step) => (
                  <View
                    key={`stair-${step}`}
                    style={[
                      styles.stairStep,
                      {
                        left: `${step * 7}%`,
                        right: `${step * 7}%`,
                        bottom: `${step * 20}%`,
                      },
                    ]}
                  />
                ))}
              </View>
            ) : obstacle.kind === "barrier" ? (
              <View style={styles.barrierShell}>
                <Text style={styles.barrierMark}>◢ ◣ ◢</Text>
              </View>
            ) : obstacle.kind === "gate" ? (
              <View style={styles.gateShell}>
                <View style={styles.gatePost} />
                <View style={styles.gateBar} />
                <View style={styles.gatePost} />
              </View>
            ) : obstacle.kind === "key" ? (
              <View style={styles.keyToken}>
                <View style={styles.keyRing}>
                  <View style={styles.keyHole} />
                </View>
                <View style={styles.keyStem}>
                  <View style={styles.keyTooth} />
                </View>
              </View>
            ) : (
              <View style={styles.coinToken}>
                <Text style={[styles.coinStar, { fontSize: Math.max(11, itemHeight * 0.62) }]}>★</Text>
              </View>
            )}
          </View>
        );
      })}

      <Animated.View
        style={[
          styles.runnerWrapper,
          {
            left: sceneSize.width / 2 - runnerWidth / 2,
            bottom: runnerBottom,
            width: runnerWidth,
            transform: [
              { translateX: laneTranslation },
              { translateY: playerVerticalOffset },
              { scaleY: slideScale },
              { rotate: runnerTilt },
            ],
          },
        ]}
      >
        <EllipseShadow width={runnerWidth} />
        <RunnerBackArt character={character} size={runnerWidth} />
      </Animated.View>
    </View>
  );
};

function EllipseShadow({ width }: { width: number }) {
  return (
    <View pointerEvents="none" style={[styles.runnerShadow, { width: width * 0.78 }]} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#59D4EC",
    position: "relative",
  },
  sceneArtwork: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  movingGlow: {
    position: "absolute",
    left: "37%",
    top: "20%",
    width: "26%",
    height: "56%",
    borderRadius: 120,
    backgroundColor: "#FFE78D",
  },
  obstacleItem: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  trainShell: {
    flex: 1,
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#4B4B59",
    backgroundColor: "#EB9453",
    shadowColor: "#171A25",
    shadowOpacity: 0.35,
    shadowRadius: 7,
    elevation: 8,
  },
  trainRoof: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "63%",
    backgroundColor: "#74727D",
    borderBottomWidth: 3,
    borderBottomColor: "#4D4D58",
    justifyContent: "space-evenly",
    paddingHorizontal: "18%",
  },
  roofVent: {
    width: "60%",
    height: 3,
    borderRadius: 3,
    backgroundColor: "#454751",
    alignSelf: "center",
  },
  trainFront: {
    position: "absolute",
    left: "10%",
    right: "10%",
    bottom: "13%",
    height: "34%",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  trainWindow: {
    width: "34%",
    height: "82%",
    borderRadius: 5,
    backgroundColor: "#70CDE8",
    borderWidth: 2,
    borderColor: "#3D4C65",
  },
  trainLamp: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    bottom: -10,
    alignSelf: "center",
    backgroundColor: "#F6525E",
    borderWidth: 1,
    borderColor: "#752F43",
  },
  trainBumper: {
    position: "absolute",
    left: "8%",
    right: "8%",
    bottom: 0,
    height: "10%",
    backgroundColor: "#4A4B55",
    borderTopWidth: 2,
    borderColor: "#8B8990",
  },
  stairsShell: {
    flex: 1,
    width: "100%",
    backgroundColor: "#B96848",
    borderWidth: 2,
    borderColor: "#F4C26D",
    transform: [{ skewX: "-8deg" }],
  },
  stairStep: {
    position: "absolute",
    height: "19%",
    borderTopWidth: 2,
    borderColor: "#FFE0A0",
    backgroundColor: "#E99A52",
  },
  barrierShell: {
    flex: 1,
    width: "100%",
    backgroundColor: "#E24650",
    borderWidth: 2,
    borderColor: "#FFF0D1",
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#201923",
    shadowOpacity: 0.32,
    shadowRadius: 4,
    elevation: 6,
  },
  barrierMark: {
    color: "#FFF2D6",
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 2,
  },
  gateShell: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  gatePost: {
    width: "12%",
    height: "100%",
    backgroundColor: "#F6C24D",
    borderWidth: 1,
    borderColor: "#7D4A49",
    borderRadius: 3,
  },
  gateBar: {
    position: "absolute",
    left: "8%",
    right: "8%",
    top: "5%",
    height: "36%",
    backgroundColor: "#E44858",
    borderWidth: 2,
    borderColor: "#FFF0D6",
    borderRadius: 4,
  },
  keyToken: {
    flex: 1,
    width: "100%",
    borderRadius: 99,
    borderWidth: 2,
    borderColor: "#FFF0A3",
    backgroundColor: "#F4C547",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6A4719",
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 7,
  },
  keyRing: {
    position: "absolute",
    left: "12%",
    width: "38%",
    aspectRatio: 1,
    borderRadius: 99,
    borderWidth: 2.5,
    borderColor: "#815126",
    alignItems: "center",
    justifyContent: "center",
  },
  keyHole: {
    width: "36%",
    aspectRatio: 1,
    borderRadius: 99,
    backgroundColor: "#F4C547",
  },
  keyStem: {
    position: "absolute",
    left: "43%",
    right: "10%",
    top: "47%",
    height: 3,
    borderRadius: 3,
    backgroundColor: "#815126",
  },
  keyTooth: {
    position: "absolute",
    right: "20%",
    top: 1,
    width: 3,
    height: 5,
    backgroundColor: "#815126",
  },
  coinToken: {
    flex: 1,
    width: "100%",
    borderRadius: 99,
    borderWidth: 3,
    borderColor: "#FFF2A5",
    backgroundColor: "#FFC832",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6A4719",
    shadowOpacity: 0.55,
    shadowRadius: 8,
    elevation: 7,
  },
  coinStar: {
    color: "#D88B18",
    fontWeight: "900",
    textShadowColor: "#FFF0A1",
    textShadowRadius: 3,
  },
  runnerWrapper: {
    position: "absolute",
    zIndex: 30,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  runnerShadow: {
    position: "absolute",
    bottom: 5,
    height: 17,
    borderRadius: 99,
    backgroundColor: "#1B1D25",
    opacity: 0.25,
  },
});
