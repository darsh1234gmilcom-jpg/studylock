import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  addRunPoints,
  PlayerShopState,
  RUNNER_CHARACTERS,
} from "../lib/charactersShop";
import {
  canPayWithKeysToRevive,
  collectKeys,
  getReviveKeyCost,
  INITIAL_KEYS_COUNT,
  MAX_REVIVES_PER_RUN,
  PlayerKeysAndRunState,
  reviveByCorrectHistoryAnswer,
  reviveBySpendingKeys,
  startNewRun,
} from "../lib/runReviveAndKeys";
import { AmusementRunnerCanvas } from "./AmusementRunnerCanvas";
import { CartoonSplashLoader } from "./CartoonSplashLoader";
import { CharactersShopModal } from "./CharactersShopModal";
import { ReviveOnCrashModal } from "./ReviveOnCrashModal";

type AudioTrackMode = "song1" | "song2" | "muted";

const DEFAULT_SHOP_STATE: PlayerShopState = {
  points: 0,
  ownedCharacterIds: ["char-01"],
  selectedCharacterId: "char-01",
  lastDailyBonusDate: null,
};

const DEFAULT_KEYS_STATE: PlayerKeysAndRunState = {
  keys: INITIAL_KEYS_COUNT,
  revivesUsedInCurrentRun: 0,
  maxRevivesPerRun: MAX_REVIVES_PER_RUN,
};

function formatElapsedTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return `${mm}:${ss}`;
}

export const Mo7dyAmusementScreen: React.FC = () => {
  const [isSplashVisible, setIsSplashVisible] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [shopVisible, setShopVisible] = useState<boolean>(false);
  const [reviveModalVisible, setReviveModalVisible] = useState<boolean>(false);
  const [audioMode, setAudioMode] = useState<AudioTrackMode>("song1");
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [shopState, setShopState] = useState<PlayerShopState>(DEFAULT_SHOP_STATE);
  const [keysState, setKeysState] = useState<PlayerKeysAndRunState>(DEFAULT_KEYS_STATE);
  const [statusBanner, setStatusBanner] = useState<string>(
    "اطلع على السلم فوق القطر أو اقفز فوق الحواجز واجمع النقاط والمفاتيح!"
  );

  const soundRef = useRef<{
    unloadAsync?: () => Promise<void>;
    stopAsync?: () => Promise<void>;
    playAsync?: () => Promise<void>;
  } | null>(null);

  const activePlay = isRunning && !shopVisible && !reviveModalVisible;

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  // عدّاد وقت اللعب الفعلي خلال الجولة
  useEffect(() => {
    if (!activePlay) return;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [activePlay]);

  useEffect(() => {
    let mounted = true;

    const loadSelectedTrack = async () => {
      try {
        if (soundRef.current?.unloadAsync) {
          await soundRef.current.unloadAsync().catch(() => {});
          soundRef.current = null;
        }

        if (audioMode === "muted") return;

        const avModule = await import("expo-av");
        if (!mounted || !avModule?.Audio?.Sound) return;

        const sourceAsset =
          audioMode === "song1"
            ? require("../assets/audio/tab_leh_bahebak.mp3")
            : require("../assets/audio/song_two.mp3");

        const { sound } = await avModule.Audio.Sound.createAsync(sourceAsset, {
          shouldPlay: true,
          isLooping: true,
          volume: 0.65,
        });

        if (!mounted) {
          await sound.unloadAsync().catch(() => {});
          return;
        }

        soundRef.current = sound;
      } catch {
        // تجاهل آمن في حال عدم وجود حزمة الصوت أو أحد ملفات المقاطع الصوتية
      }
    };

    loadSelectedTrack();

    return () => {
      mounted = false;
      if (soundRef.current?.unloadAsync) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, [audioMode]);

  const cycleAudioMode = () => {
    setAudioMode((prev) => {
      if (prev === "song1") return "song2";
      if (prev === "song2") return "muted";
      return "song1";
    });
  };

  const audioButtonLabel =
    audioMode === "song1"
      ? "أغنية 1"
      : audioMode === "song2"
      ? "أغنية 2"
      : "صوت: مكتوم";

  const selectedCharacter = useMemo(() => {
    return (
      RUNNER_CHARACTERS.find((c) => c.id === shopState.selectedCharacterId) ??
      RUNNER_CHARACTERS[0]
    );
  }, [shopState.selectedCharacterId]);

  const handleCollectPoints = (pts: number) => {
    setShopState((prev) => addRunPoints(prev, pts));
  };

  const handleCollectKey = (amount: number) => {
    setKeysState((prev) => collectKeys(prev, amount));
    setStatusBanner("تم جمع مفتاح جديد! يمكنك استخدامه للرجوع بعد الاصطدام.");
  };

  const handlePlayerCrash = () => {
    setIsRunning(false);
    setReviveModalVisible(true);
  };

  const handleRevivedByAnswer = () => {
    const res = reviveByCorrectHistoryAnswer(keysState, true);
    setReviveModalVisible(false);
    if (res.revived) {
      setKeysState(res.state);
      setIsRunning(true);
      setStatusBanner("إجابة صحيحة! عدت للركض في الملاهي.");
    } else {
      setKeysState(startNewRun(res.state));
      setElapsedSeconds(0);
      setIsRunning(true);
      setStatusBanner(res.reason ?? "بدأت جولة جديدة.");
    }
  };

  const handleRevivedByKeys = () => {
    const res = reviveBySpendingKeys(keysState);
    setReviveModalVisible(false);
    if (res.revived) {
      setKeysState(res.state);
      setIsRunning(true);
      setStatusBanner("تم استخدام المفاتيح والرجوع للجري!");
    } else if (res.reason) {
      setStatusBanner(res.reason);
    }
  };

  const handleGiveUpRun = () => {
    setReviveModalVisible(false);
    setKeysState((prev) => startNewRun(prev));
    setElapsedSeconds(0);
    setIsRunning(true);
    setStatusBanner("تم بدء جولة جديدة في ملاهي Mo7dy.");
  };

  const openShop = () => {
    setIsRunning(false);
    setShopVisible(true);
  };

  const closeShop = () => {
    setShopVisible(false);
    if (!reviveModalVisible) {
      setIsRunning(true);
    }
  };

  const reviveCost = getReviveKeyCost(keysState.revivesUsedInCurrentRun);
  const canUseKeys = canPayWithKeysToRevive(keysState);

  return (
    <SafeAreaView style={styles.safeArea}>
      <CartoonSplashLoader visible={isSplashVisible} />

      <View style={styles.topHud}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>النقاط</Text>
          <Text style={styles.statValue}>{shopState.points}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>الوقت</Text>
          <Text style={styles.statValue}>{formatElapsedTime(elapsedSeconds)}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>المفاتيح</Text>
          <Text style={styles.statValue}>{keysState.keys}</Text>
        </View>

        <TouchableOpacity
          style={[styles.songBtn, audioMode === "muted" && styles.songBtnMuted]}
          onPress={cycleAudioMode}
        >
          <Text style={styles.songBtnText}>{audioButtonLabel}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shopTrigger} onPress={openShop}>
          <Text style={styles.shopTriggerText}>المتجر</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.bannerText}>{statusBanner}</Text>

      <AmusementRunnerCanvas
        isRunning={activePlay}
        accentColor={selectedCharacter.accentColor}
        characterLabel={selectedCharacter.name}
        onCollectPoints={handleCollectPoints}
        onCollectKey={handleCollectKey}
        onPlayerCrash={handlePlayerCrash}
      />

      <CharactersShopModal
        visible={shopVisible}
        shopState={shopState}
        onClose={closeShop}
        onUpdateShopState={setShopState}
      />

      <ReviveOnCrashModal
        visible={reviveModalVisible}
        keysCount={keysState.keys}
        reviveKeyCost={reviveCost}
        canReviveWithKeys={canUseKeys}
        onRevivedByAnswer={handleRevivedByAnswer}
        onRevivedByKeys={handleRevivedByKeys}
        onGiveUpRun={handleGiveUpRun}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  topHud: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 5,
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#6B7280",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#111827",
  },
  songBtn: {
    backgroundColor: "#0D9488",
    paddingHorizontal: 8,
    paddingVertical: 11,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  songBtnMuted: {
    backgroundColor: "#6B7280",
  },
  songBtnText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 10,
  },
  shopTrigger: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  shopTriggerText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 11,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#92400E",
    textAlign: "center",
    marginBottom: 8,
  },
});
