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
  y: number; // 0 = أعلى المسار (بعيد)، 1 = أسفل المسار (عند اللاعب)
  kind: "barrier" | "coin" | "key";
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
  const [obstacles, setObstacles] = useState<TrackObstacle[]>([]);

  // أنيميشن حركة اليدين والرجلين أثناء الجري
  const limbSwing = useRef(new Animated.Value(0)).current;
  const jumpHeight = useRef(new Animated.Value(0)).current;
  const slideScale = useRef(new Animated.Value(1)).current;
  const parkScroll = useRef(new Animated.Value(0)).current;

  const laneRef = useRef<LaneIndex>(lane);
  laneRef.current = lane;

  const poseRef = useRef(actionPose);
  poseRef.current = actionPose;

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
    setLane((prev) => {
      const next = Math.max(0, Math.min(2, prev + delta)) as LaneIndex;
      return next;
    });
  };

  const triggerJump = () => {
    if (poseRef.current === "jump") return;
    setActionPose("jump");
    Animated.sequence([
      Animated.timing(jumpHeight, {
        toValue: -46,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(jumpHeight, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActionPose("run");
    });
  };

  const triggerSlide = () => {
    if (poseRef.current === "slide") return;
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

  // توليد وحركة العقبات والنقاط والمفاتيح في الحارات الثلاث
  useEffect(() => {
    if (!isRunning) return;

    let spawnCounter = 0;

    const tick = setInterval(() => {
      spawnCounter += 1;

      setObstacles((prev) => {
        const nextList: TrackObstacle[] = [];

        for (const item of prev) {
          const nextY = item.y + 0.055;
          const inPlayerZone = nextY >= 0.78 && nextY <= 0.96;
          const sameLane = item.lane === laneRef.current;

          if (inPlayerZone && sameLane) {
            if (item.kind === "coin") {
              onCollectPoints(50);
              continue;
            }
            if (item.kind === "key") {
              onCollectKey(1);
              continue;
            }
            if (item.kind === "barrier" && poseRef.current !== "jump") {
              onPlayerCrash();
              return [];
            }
          }

          if (nextY < 1.08) {
            nextList.push({ ...item, y: nextY });
          }
        }

        if (spawnCounter % 14 === 0) {
          const randomLane = Math.floor(Math.random() * 3) as LaneIndex;
          const roll = Math.random();
          const kind: TrackObstacle["kind"] =
            roll < 0.2 ? "key" : roll < 0.65 ? "coin" : "barrier";

          nextList.push({
            id: `obs-${Date.now()}-${spawnCounter}`,
            lane: randomLane,
            y: 0.05,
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

  return (
    <View style={styles.container}>
      {/* سماء الملاهي وعجلة فيريس الدوارة */}
      <View style={styles.fairgroundSky}>
        <Animated.View
          style={[styles.ferrisWheel, { transform: [{ rotate: ferrisSpin }] }]}
        >
          <View style={styles.ferrisSpokeH} />
          <View style={styles.ferrisSpokeV} />
        </Animated.View>
        <Text style={styles.fairTitle}>ملاهي Mo7dy الترفيهية</Text>
      </View>

      {/* مسار الجري ثلاثي الحارات */}
      <View
        {...panResponder.panHandlers}
        style={[styles.track, { width: trackWidth }]}
      >
        <View style={styles.laneDivider} />
        <View style={styles.laneDivider} />

        {/* العناصر المتحركة في المسار */}
        {obstacles.map((obs) => {
          const itemLeft = obs.lane * laneWidth + laneWidth / 2 - 18;
          const itemTop = obs.y * 250;

          return (
            <View
              key={obs.id}
              style={[
                styles.obstacleItem,
                { left: itemLeft, top: itemTop },
                obs.kind === "barrier"
                  ? styles.barrierBox
                  : obs.kind === "key"
                  ? styles.keyBox
                  : styles.coinBox,
              ]}
            >
              <Text style={styles.obstacleText}>
                {obs.kind === "barrier" ? "حاجز" : obs.kind === "key" ? "مفتاح" : "+50"}
              </Text>
            </View>
          );
        })}

        {/* شخصية اللاعب مع حركة واضحة لليدين والرجلين */}
        <Animated.View
          style={[
            styles.runnerWrapper,
            {
              left: runnerLeft,
              transform: [{ translateY: jumpHeight }, { scaleY: slideScale }],
            },
          ]}
        >
          {/* الذراع اليسرى */}
          <Animated.View
            style={[
              styles.arm,
              styles.leftArm,
              { backgroundColor: accentColor, transform: [{ rotate: leftArmRotate }] },
            ]}
          />

          {/* الرأس والجذع */}
          <View style={[styles.head, { borderColor: accentColor }]} />
          <View style={[styles.torso, { backgroundColor: accentColor }]} />

          {/* الذراع اليمنى */}
          <Animated.View
            style={[
              styles.arm,
              styles.rightArm,
              { backgroundColor: accentColor, transform: [{ rotate: rightArmRotate }] },
            ]}
          />

          {/* الرجلان */}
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

      {/* أزرار تحكم احتياطية بجانب السحب */}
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
    height: 76,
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
    top: 10,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2.5,
    borderColor: "#EC4899",
    justifyContent: "center",
    alignItems: "center",
  },
  ferrisSpokeH: {
    position: "absolute",
    width: 50,
    height: 2,
    backgroundColor: "#F472B6",
  },
  ferrisSpokeV: {
    position: "absolute",
    width: 2,
    height: 50,
    backgroundColor: "#F472B6",
  },
  fairTitle: {
    fontSize: 15,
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
    bottom: 22,
    width: 48,
    alignItems: "center",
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
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 5,
    borderRadius: 6,
  },
  obstacleItem: {
    position: "absolute",
    width: 36,
    height: 28,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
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
      
