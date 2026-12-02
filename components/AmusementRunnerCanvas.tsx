import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export type LaneIndex = 0 | 1 | 2;

export interface TrackObstacle {
  id: string;
  lane: LaneIndex;
  y: number; // 0 = بعيد في المسار، 1 = عند اللاعب
  kind: "barrier" | "coin" | "key" | "train" | "stairs";
}

interface AmusementRunnerCanvasProps {
  isRunning: boolean;
  accentColor?: string;
  characterLabel?: string;
  onCollectPoints: (pts: number) => void;
  onCollectKey: (keys: number) => void;
  onPlayerCrash: () => void;
}

const LANE_COUNT = 3;

export const AmusementRunnerCanvas: React.FC<AmusementRunnerCanvasProps> = ({
  isRunning,
  accentColor = "#FF6B35",
  characterLabel = "مؤدب الملاهي",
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

  const limbSwing = useRef(new Animated.Value(0)).current;
  const jumpHeight = useRef(new Animated.Value(0)).current;
  const slideScale = useRef(new Animated.Value(1)).current;
  const parkScroll = useRef(new Animated.Value(0)).current;

  const laneRef = useRef<LaneIndex>(lane);
  laneRef.current = lane;

  const poseRef = useRef(actionPose);
  poseRef.current = actionPose;

  const onTrainRef = useRef<boolean>(onTrainRoof);
  onTrainRef.current = onTrainRoof;

  // لو اللاعب غير الحارة وهو فوق القطر، ينزل تلقائياً لو مفيش قطر في الحارة الجديدة
  useEffect(() => {
    if (!onTrainRoof) return;
    const hasTrainInCurrentLane = obstacles.some(
      (o) => o.kind === "train" && o.lane === lane && o.y >= 0.65 && o.y <= 1.05
    );
    if (!hasTrainInCurrentLane) {
      setOnTrainRoof(false);
    }
  }, [lane, obstacles, onTrainRoof]);

  useEffect(() => {
    if (!isRunning) {
      limbSwing.stopAnimation();
      parkScroll.stopAnimation();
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
      ])
    );

    const scrollLoop = Animated.loop(
      Animated.timing(parkScroll, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      })
    );

    swingLoop.start();
    scrollLoop.start();

    return () => {
      swingLoop.stop();
      scrollLoop.stop();
    };
  }, [isRunning, limbSwing, parkScroll]);

  const moveLane = (delta: -1 | 1) => {
    setLane((prev) => Math.max(0, Math.min(2, prev + delta)) as LaneIndex);
  };

  const triggerJump = () => {
    if (poseRef.current === "jump") return;
    setActionPose("jump");
    Animated.sequence([
      Animated.timing(jumpHeight, {
        toValue: onTrainRef.current ? -72 : -52,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(jumpHeight, {
        toValue: onTrainRef.current ? -26 : 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActionPose("run");
    });
  };

  const triggerSlide = () => {
    if (poseRef.current === "slide") return;
    if (onTrainRef.current) {
      setOnTrainRoof(false);
    }
    setActionPose("slide");
    Animated.sequence([
      Animated.timing(slideScale, {
        toValue: 0.62,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.delay(240),
      Animated.timing(slideScale, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActionPose("run");
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, gestureState) => {
          const { dx, dy } = gestureState;
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 22) {
            moveLane(dx > 0 ? 1 : -1);
          } else if (dy < -24) {
            triggerJump();
          } else if (dy > 24) {
            triggerSlide();
          }
        },
      }),
    []
  );

  // حركة القطارات والسلالم والعملات والمفاتيح والحواجز
  useEffect(() => {
    if (!isRunning) return;

    let spawnCounter = 0;

    const tick = setInterval(() => {
      spawnCounter += 1;

      setObstacles((prev) => {
        const nextList: TrackObstacle[] = [];
        let stillOverTrain = false;

        for (const item of prev) {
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
              // السلم يطلع اللاعب فوق القطر
              setOnTrainRoof(true);
              stillOverTrain = true;
              continue;
            }
            if (item.kind === "train") {
              if (onTrainRef.current || poseRef.current === "jump") {
                setOnTrainRoof(true);
                stillOverTrain = true;
              } else {
                onPlayerCrash();
                return [];
              }
            }
            if (item.kind === "barrier") {
              // الحاجز الأرضي يتعداه اللاعب لو كان قافزاً أو فوق القطر
              if (!onTrainRef.current && poseRef.current !== "jump") {
                onPlayerCrash();
                return [];
              }
            }
          }

          if (nextY < 1.1) {
            nextList.push({ ...item, y: nextY });
          }
        }

        if (onTrainRef.current && !stillOverTrain) {
          setOnTrainRoof(false);
        }

        if (spawnCounter % 15 === 0) {
          const randomLane = Math.floor(Math.random() * 3) as LaneIndex;
          const roll = Math.random();

          let kind: TrackObstacle["kind"] = "coin";
          if (roll < 0.16) {
            kind = "key";
          } else if (roll < 0.34) {
            kind = "stairs";
          } else if (roll < 0.56) {
            kind = "train";
          } else if (roll < 0.78) {
            kind = "barrier";
          }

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
  }, [isRunning, onCollectKey, onCollectPoints, onPlayerCrash]);

  const leftArmRotate = limbSwing.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-42deg", "42deg"],
  });

  const rightArmRotate = limbSwing.interpolate({
    inputRange: [-1, 1],
    outputRange: ["42deg", "-42deg"],
  });

  const leftLegRotate = limbSwing.interpolate({
    inputRange: [-1, 1],
    outputRange: ["38deg", "-38deg"],
  });

  const rightLegRotate = limbSwing.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-38deg", "38deg"],
  });

  const ferrisSpin = parkScroll.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const runnerLeft = lane * laneWidth + laneWidth / 2 - 24;
  const roofLift = onTrainRoof ? -26 : 0;

  return (
    <View style={styles.container}>
      <View style={styles.fairgroundSky}>
        <Animated.View
          style={[styles.ferrisWheel, { transform: [{ rotate: ferrisSpin }] }]}
        >
          <View style={styles.ferrisSpokeH} />
          <View style={styles.ferrisSpokeV} />
        </Animated.View>
        <Text style={styles.fairTitle}>
          ملاهي Mo7dy • {onTrainRoof ? "فوق القطر" : "على المسار"}
        </Text>
      </View>

      <View
        {...panResponder.panHandlers}
        style={[styles.track, { width: trackWidth }]}
      >
        <View style={styles.laneDivider} />
        <View style={styles.laneDivider} />

        {obstacles.map((obs) => {
          const isTrain = obs.kind === "train";
          const itemWidth = isTrain ? laneWidth - 14 : 42;
          const itemHeight = isTrain ? 64 : obs.kind === "stairs" ? 42 : 28;
          const itemLeft = obs.lane * laneWidth + (laneWidth - itemWidth) / 2;
          const itemTop = obs.y * 235;

          return (
            <View
              key={obs.id}
              style={[
                styles.obstacleItem,
                {
                  left: itemLeft,
                  top: itemTop,
                  width: itemWidth,
                  height: itemHeight,
                },
                obs.kind === "train"
                  ? styles.trainBox
                  : obs.kind === "stairs"
                  ? styles.stairsBox
                  : obs.kind === "barrier"
                  ? styles.barrierBox
                  : obs.kind === "key"
                  ? styles.keyBox
                  : styles.coinBox,
              ]}
            >
              <Text style={styles.obstacleText}>
                {obs.kind === "train"
                  ? "قطار ملاهي"
                  : obs.kind === "stairs"
                  ? "سلم ↗"
                  : obs.kind === "barrier"
                  ? "حاجز"
                  : obs.kind === "key"
                  ? "مفتاح"
                  : "+50"}
              </Text>
            </View>
          );
        })}

        <Animated.View
          style={[
            styles.runnerWrapper,
            {
              left: runnerLeft,
              bottom: 22 - roofLift,
              transform: [{ translateY: jumpHeight }, { scaleY: slideScale }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.arm,
              styles.leftArm,
              { backgroundColor: accentColor, transform: [{ rotate: leftArmRotate }] },
            ]}
          />
          <View style={[styles.head, { borderColor: accentColor }]} />
          <View style={[styles.torso, { backgroundColor: accentColor }]} />
          <Animated.View
            style={[
              styles.arm,
              styles.rightArm,
              { backgroundColor: accentColor, transform: [{ rotate: rightArmRotate }] },
            ]}
          />
          <View style={styles.legsRow}>
            <Animated.View
              style={[styles.leg, { transform: [{ rotate: leftLegRotate }] }]}
            />
            <Animated.View
              style={[styles.leg, { transform: [{ rotate: rightLegRotate }] }]}
            />
          </View>
          <Text style={styles.runnerTag} numberOfLines={1}>
            {characterLabel}
          </Text>
        </Animated.View>
      </View>

      <View style={styles.controlsBar}>
        <TouchableOpacity style={styles.ctrlBtn} onPress={() => moveLane(-1)}>
          <Text style={styles.ctrlText}>يسار</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlBtn} onPress={triggerJump}>
          <Text style={styles.ctrlText}>قفز</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlBtn} onPress={triggerSlide}>
          <Text style={styles.ctrlText}>انزلاق</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ctrlBtn} onPress={() => moveLane(1)}>
          <Text style={styles.ctrlText}>يمين</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    width: "100%",
  },
  fairgroundSky: {
    width: "100%",
    height: 72,
    backgroundColor: "#E0F2FE",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderBottomWidth: 2,
    borderBottomColor: "#F59E0B",
  },
  ferrisWheel: {
    position: "absolute",
    left: 22,
    top: 9,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: "#EC4899",
    justifyContent: "center",
    alignItems: "center",
  },
  ferrisSpokeH: {
    position: "absolute",
    width: 48,
    height: 2,
    backgroundColor: "#F472B6",
  },
  ferrisSpokeV: {
    position: "absolute",
    width: 2,
    height: 48,
    backgroundColor: "#F472B6",
  },
  fairTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  track: {
    height: 310,
    backgroundColor: "#FEF3C7",
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    flexDirection: "row",
    position: "relative",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#F59E0B",
  },
  laneDivider: {
    flex: 1,
    borderRightWidth: 2,
    borderRightColor: "rgba(217, 119, 6, 0.35)",
    borderStyle: "dashed",
  },
  runnerWrapper: {
    position: "absolute",
    width: 48,
    alignItems: "center",
    zIndex: 5,
  },
  head: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FDE68A",
    borderWidth: 2.5,
    marginBottom: 2,
  },
  torso: {
    width: 16,
    height: 22,
    borderRadius: 6,
  },
  arm: {
    position: "absolute",
    top: 20,
    width: 6,
    height: 18,
    borderRadius: 3,
  },
  leftArm: {
    left: 7,
  },
  rightArm: {
    right: 7,
  },
  legsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },
  leg: {
    width: 6,
    height: 18,
    backgroundColor: "#1E293B",
    borderRadius: 3,
  },
  runnerTag: {
    marginTop: 3,
    fontSize: 10,
    fontWeight: "700",
    color: "#111827",
    backgroundColor: "rgba(255,255,255,0.88)",
    paddingHorizontal: 5,
    borderRadius: 6,
  },
  obstacleItem: {
    position: "absolute",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  trainBox: {
    backgroundColor: "#7C3AED",
    borderWidth: 2,
    borderColor: "#DDD6FE",
  },
  stairsBox: {
    backgroundColor: "#0284C7",
    borderWidth: 2,
    borderColor: "#BAE6FD",
  },
  barrierBox: {
    backgroundColor: "#DC2626",
  },
  coinBox: {
    backgroundColor: "#F59E0B",
  },
  keyBox: {
    backgroundColor: "#10B981",
  },
  obstacleText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
  },
  controlsBar: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    width: "100%",
    gap: 8,
    marginTop: 10,
  },
  ctrlBtn: {
    flex: 1,
    backgroundColor: "#1E293B",
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  ctrlText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
});
            
