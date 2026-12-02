import React, { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface CartoonSplashLoaderProps {
  visible: boolean;
  label?: string;
  progress?: number; // قيمة اختيارية بين 0 و 1
}

export const CartoonSplashLoader: React.FC<CartoonSplashLoaderProps> = ({
  visible,
  label = "جاري تجهيز ملاهي Mo7dy...",
  progress,
}) => {
  const [bounceAnim] = useState(() => new Animated.Value(0));
  const [barAnim] = useState(() => new Animated.Value(0.15));

  useEffect(() => {
    if (!visible) return;

    const bounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -10,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 360,
          useNativeDriver: true,
        }),
      ])
    );

    bounceLoop.start();
    return () => bounceLoop.stop();
  }, [visible, bounceAnim]);

  useEffect(() => {
    if (!visible) return;

    if (typeof progress === "number") {
      const clamped = Math.max(0.05, Math.min(1, progress));
      Animated.timing(barAnim, {
        toValue: clamped,
        duration: 220,
        useNativeDriver: false,
      }).start();
      return;
    }

    const indetLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(barAnim, {
          toValue: 0.9,
          duration: 900,
          useNativeDriver: false,
        }),
        Animated.timing(barAnim, {
          toValue: 0.2,
          duration: 700,
          useNativeDriver: false,
        }),
      ])
    );

    indetLoop.start();
    return () => indetLoop.stop();
  }, [visible, progress, barAnim]);

  const widthPercent = barAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["5%", "100%"],
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.topCard}>
          <Animated.View
            style={[styles.badgeCircle, { transform: [{ translateY: bounceAnim }] }]}
          >
            <Text style={styles.badgeText}>M7</Text>
          </Animated.View>
          <Text style={styles.gameTitle}>Mo7dy Park</Text>
          <Text style={styles.subCaption}>مغامرة الركض والتاريخ في الملاهي</Text>
        </View>

        {/* شريط التحميل الكرتوني السفلي */}
        <View style={styles.bottomLoaderCard}>
          <Text style={styles.loaderLabel}>{label}</Text>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { width: widthPercent }]} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#0F172A",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 44,
  },
  topCard: {
    marginTop: 48,
    alignItems: "center",
  },
  badgeCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#F59E0B",
    borderWidth: 4,
    borderColor: "#FEF08A",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  badgeText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#111827",
  },
  gameTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  subCaption: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FDE68A",
    textAlign: "center",
  },
  bottomLoaderCard: {
    backgroundColor: "#1E293B",
    borderRadius: 20,
    padding: 18,
    borderWidth: 2,
    borderColor: "#F59E0B",
  },
  loaderLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#F8FAFC",
    textAlign: "right",
    marginBottom: 12,
  },
  track: {
    height: 14,
    backgroundColor: "#334155",
    borderRadius: 999,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#64748B",
  },
  fill: {
    height: "100%",
    backgroundColor: "#22C55E",
    borderRadius: 999,
  },
});
