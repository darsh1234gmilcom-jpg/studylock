import { useRef } from "react";
import { Image, Text, View } from "react-native";
import type {
  ItemKind,
  Lane,
  RunnerAction,
  RunnerItem,
} from "@/lib/game/engine";

type RunnerFieldProps = {
  items: RunnerItem[];
  lane: Lane;
  action: RunnerAction;
  shieldActive: boolean;
  magnetActive: boolean;
  onLaneChange: (direction: -1 | 1) => void;
  onAction: (action: Exclude<RunnerAction, null>) => void;
};

const ART: Record<ItemKind, { icon: string; color: string; label: string }> = {
  coin: { icon: "●", color: "#FFD75E", label: "كرة ذهبية" },
  cup: { icon: "🏆", color: "#FFCF54", label: "كأس تحدي" },
  barrier: { icon: "🚧", color: "#F0A45C", label: "حاجز" },
  defender: { icon: "🧤", color: "#F26E6E", label: "مدافع" },
  shield: { icon: "🛡️", color: "#75D7F2", label: "درع" },
  magnet: { icon: "🧲", color: "#F397A5", label: "مغناطيس" },
};

export function RunnerField({
  items,
  lane,
  action,
  shieldActive,
  magnetActive,
  onLaneChange,
  onAction,
}: RunnerFieldProps) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const finishTouch = (x: number, y: number) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = x - start.x;
    const dy = y - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) onLaneChange(dx > 0 ? 1 : -1);
    else onAction(dy < 0 ? "jump" : "slide");
  };

  return (
    <View
      accessibilityLabel="ملعب كرة قدم بثلاث حارات"
      onTouchStart={(event) => {
        touchStart.current = {
          x: event.nativeEvent.pageX,
          y: event.nativeEvent.pageY,
        };
      }}
      onTouchEnd={(event) =>
        finishTouch(event.nativeEvent.pageX, event.nativeEvent.pageY)
      }
      onTouchCancel={() => {
        touchStart.current = null;
      }}
      style={styles.field}
    >
      <View pointerEvents="none" style={styles.fieldGlow} />
      <View pointerEvents="none" style={styles.topBox} />
      <View pointerEvents="none" style={styles.bottomBox} />
      <View pointerEvents="none" style={styles.midline} />
      <View pointerEvents="none" style={styles.centerCircle} />
      <View
        pointerEvents="none"
        style={[styles.laneLine, { left: "33.333%" }]}
      />
      <View
        pointerEvents="none"
        style={[styles.laneLine, { left: "66.666%" }]}
      />
      <View pointerEvents="none" style={styles.pitchLabel}>
        <Text style={styles.pitchLabelText}>MO7DY STADIUM</Text>
      </View>

      {items.map((item) => {
        const art = ART[item.kind];
        const isCoin = item.kind === "coin";
        return (
          <View
            key={item.id}
            accessible
            accessibilityLabel={art.label}
            style={[
              styles.item,
              {
                left: `${((item.lane + 0.5) / 3) * 100}%`,
                top: `${Math.min(89, 10 + item.y * 78)}%`,
                backgroundColor: isCoin ? "#FFF1B4" : "#102A28D9",
                borderColor: art.color,
                width: isCoin ? 22 : 43,
                height: isCoin ? 22 : 43,
                borderRadius: isCoin ? 11 : 15,
                marginLeft: isCoin ? -11 : -21.5,
                marginTop: isCoin ? -11 : -21.5,
              },
            ]}
          >
            <Text
              style={[
                styles.itemIcon,
                { color: art.color, fontSize: isCoin ? 15 : 22 },
              ]}
            >
              {art.icon}
            </Text>
          </View>
        );
      })}

      <View
        pointerEvents="none"
        style={[
          styles.playerAura,
          {
            left: `${((lane + 0.5) / 3) * 100}%`,
            bottom:
              action === "jump" ? "27%" : action === "slide" ? "3%" : "8%",
            borderColor: shieldActive
              ? "#8AE9FF"
              : magnetActive
                ? "#FFB5C1"
                : "#E6C96C66",
          },
        ]}
      />
      <Image
        accessibilityLabel="Mo7dy اللاعب بالكاب والنظارة"
        source={require("../../assets/images/player.png")}
        resizeMode="contain"
        style={[
          styles.player,
          {
            left: `${((lane + 0.5) / 3) * 100}%`,
            bottom:
              action === "jump" ? "28%" : action === "slide" ? "2%" : "7%",
            transform: [
              { translateX: -39 },
              { scale: action === "slide" ? 0.82 : 1 },
            ],
          },
        ]}
      />
      <View style={styles.laneDots} pointerEvents="none">
        {[0, 1, 2].map((dot) => (
          <View
            key={dot}
            style={[styles.laneDot, lane === dot && styles.laneDotActive]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = {
  field: {
    flex: 1,
    minHeight: 310,
    overflow: "hidden" as const,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "#B9E9C965",
    backgroundColor: "#16724C",
    position: "relative" as const,
  },
  fieldGlow: {
    ...({
      position: "absolute",
      left: "0%",
      top: "0%",
      right: "0%",
      bottom: "0%",
    } as const),
    backgroundColor: "#4BAE6D1A",
  },
  laneLine: {
    position: "absolute" as const,
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "#D7F1D850",
  },
  midline: {
    position: "absolute" as const,
    left: 0,
    right: 0,
    top: "49.7%" as const,
    borderTopWidth: 1,
    borderColor: "#E3F6DC66",
  },
  centerCircle: {
    position: "absolute" as const,
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 1,
    borderColor: "#E3F6DC66",
    left: "50%" as const,
    top: "50%" as const,
    marginLeft: -54,
    marginTop: -54,
  },
  topBox: {
    position: "absolute" as const,
    width: "60%" as const,
    height: "11%" as const,
    borderWidth: 1,
    borderColor: "#E3F6DC66",
    borderTopWidth: 0,
    borderRadius: 0,
    left: "20%" as const,
    top: 0,
  },
  bottomBox: {
    position: "absolute" as const,
    width: "68%" as const,
    height: "13%" as const,
    borderWidth: 1,
    borderColor: "#E3F6DC66",
    borderBottomWidth: 0,
    left: "16%" as const,
    bottom: 0,
  },
  pitchLabel: {
    position: "absolute" as const,
    alignSelf: "center" as const,
    top: "3%" as const,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#0B4C3975",
    borderRadius: 10,
  },
  pitchLabelText: {
    color: "#D0EBD0",
    fontSize: 9,
    fontWeight: "900" as const,
    letterSpacing: 1.5,
  },
  item: {
    position: "absolute" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 2,
    shadowColor: "#00150D",
    shadowOpacity: 0.32,
    shadowRadius: 8,
    elevation: 4,
  },
  itemIcon: { textAlign: "center" as const, fontWeight: "900" as const },
  playerAura: {
    position: "absolute" as const,
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    left: "50%" as const,
    marginLeft: -41,
    opacity: 0.8,
  },
  player: {
    position: "absolute" as const,
    width: 78,
    height: 102,
  },
  laneDots: {
    position: "absolute" as const,
    bottom: 11,
    alignSelf: "center" as const,
    flexDirection: "row" as const,
    gap: 7,
    backgroundColor: "#09251F88",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  laneDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#D9F5DC66",
  },
  laneDotActive: { width: 18, backgroundColor: "#FFE58D" },
};
