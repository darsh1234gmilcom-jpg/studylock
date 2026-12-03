import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useAudioPlayer } from "expo-audio";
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

function configureMusicPlayer(player: ReturnType<typeof useAudioPlayer>): void {
  player.loop = true;
  player.volume = 0.65;
}

const MusicAudioController: React.FC<{ audioMode: AudioTrackMode }> = ({ audioMode }) => {
  const musicPlayer = useAudioPlayer(
    require("../assets/audio/tab_leh_bahebak.mp3"),
  );

  useEffect(() => {
    try {
      if (audioMode === "muted") {
        musicPlayer.pause();
        return;
      }
      musicPlayer.replace(
        audioMode === "song1"
          ? require("../assets/audio/tab_leh_bahebak.mp3")
          : require("../assets/audio/song_two.mp3"),
      );
      configureMusicPlayer(musicPlayer);
      musicPlayer.play();
    } catch {
      // لا توقف الجولة إذا تعذر تشغيل الصوت على جهاز غير مدعوم.
    }
    return () => musicPlayer.pause();
  }, [audioMode, musicPlayer]);

  return null;
};

export const Mo7dyAmusementScreen: React.FC = () => {
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [isClientReady, setIsClientReady] = useState(false);
  const [isRunning, setIsRunning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [shopVisible, setShopVisible] = useState(false);
  const [reviveModalVisible, setReviveModalVisible] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioTrackMode>("song1");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [shopState, setShopState] = useState<PlayerShopState>(DEFAULT_SHOP_STATE);
  const [keysState, setKeysState] = useState<PlayerKeysAndRunState>(DEFAULT_KEYS_STATE);
  const [statusBanner, setStatusBanner] = useState(
    "اسحب للتبديل · ↑ للقفز · ↓ للانزلاق",
  );

  const activePlay =
    isRunning &&
    !isSplashVisible &&
    !shopVisible &&
    !reviveModalVisible &&
    !isPaused;

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsClientReady(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!activePlay) return;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [activePlay]);

  const cycleAudioMode = useCallback(() => {
    setAudioMode((previous) => {
      if (previous === "song1") return "song2";
      if (previous === "song2") return "muted";
      return "song1";
    });
  }, []);

  const audioButtonLabel =
    audioMode === "song1"
      ? "أغنية 1"
      : audioMode === "song2"
        ? "أغنية 2"
        : "مكتوم";

  const selectedCharacter = useMemo(() => {
    return (
      RUNNER_CHARACTERS.find((character) => character.id === shopState.selectedCharacterId) ??
      RUNNER_CHARACTERS[0]
    );
  }, [shopState.selectedCharacterId]);

  const handleCollectPoints = useCallback((points: number) => {
    setShopState((previous) => addRunPoints(previous, points));
  }, []);

  const handleCollectKey = useCallback((amount: number) => {
    setKeysState((previous) => collectKeys(previous, amount));
    setStatusBanner("مفتاح جديد! تقدر تستخدمه للرجوع بعد الاصطدام.");
  }, []);

  const handlePlayerCrash = useCallback(() => {
    setIsRunning(false);
    setIsPaused(false);
    setReviveModalVisible(true);
  }, []);

  const handleRevivedByAnswer = () => {
    const result = reviveByCorrectHistoryAnswer(keysState, true);
    setReviveModalVisible(false);
    if (result.revived) {
      setKeysState(result.state);
      setIsPaused(false);
      setIsRunning(true);
      setStatusBanner("إجابة صحيحة! رجعت للجري.");
    } else {
      setKeysState(startNewRun(result.state));
      setElapsedSeconds(0);
      setIsPaused(false);
      setIsRunning(true);
      setStatusBanner(result.reason ?? "بدأت جولة جديدة.");
    }
  };

  const handleRevivedByKeys = () => {
    const result = reviveBySpendingKeys(keysState);
    setReviveModalVisible(false);
    if (result.revived) {
      setKeysState(result.state);
      setIsPaused(false);
      setIsRunning(true);
      setStatusBanner("استخدمت مفتاح ورجعت للسباق!");
    } else if (result.reason) {
      setStatusBanner(result.reason);
    }
  };

  const handleGiveUpRun = () => {
    setReviveModalVisible(false);
    setKeysState((previous) => startNewRun(previous));
    setElapsedSeconds(0);
    setIsPaused(false);
    setIsRunning(true);
    setStatusBanner("جولة جديدة بدأت في ملاهي Mo7dy.");
  };

  const openShop = () => {
    setIsRunning(false);
    setIsPaused(false);
    setShopVisible(true);
  };

  const closeShop = () => {
    setShopVisible(false);
    if (!reviveModalVisible) setIsRunning(true);
  };

  const resumeRun = () => setIsPaused(false);
  const pauseRun = () => setIsPaused(true);
  const reviveCost = getReviveKeyCost(keysState.revivesUsedInCurrentRun);
  const canUseKeys = canPayWithKeysToRevive(keysState);
  const coinCount = Math.floor(shopState.points / 50);

  return (
    <SafeAreaView style={styles.safeArea}>
      {isClientReady && <MusicAudioController audioMode={audioMode} />}
      <StatusBar style="dark" />
      <View style={styles.gameStage}>
        <AmusementRunnerCanvas
          isRunning={activePlay}
          character={selectedCharacter}
          onCollectPoints={handleCollectPoints}
          onCollectKey={handleCollectKey}
          onPlayerCrash={handlePlayerCrash}
        />

        <View pointerEvents="box-none" style={styles.hudLayer}>
          <View pointerEvents="box-none" style={styles.topHud}>
            <TouchableOpacity
              accessibilityLabel="إيقاف اللعبة مؤقتاً"
              activeOpacity={0.78}
              onPress={pauseRun}
              style={styles.pauseButton}
            >
              <Text style={styles.pauseGlyph}>Ⅱ</Text>
            </TouchableOpacity>

            <View style={styles.scorePanel}>
              <View style={styles.starBadge}>
                <Text style={styles.starGlyph}>★</Text>
              </View>
              <View style={styles.scoreTextGroup}>
                <Text style={styles.scoreCaption}>النقاط</Text>
                <Text numberOfLines={1} style={styles.scoreValue}>
                  {shopState.points}
                </Text>
              </View>
            </View>

            <View style={styles.walletPanel}>
              <View style={styles.walletRow}>
                <Text style={styles.walletGlyph}>🪙</Text>
                <Text style={styles.walletValue}>{coinCount}</Text>
              </View>
              <View style={styles.walletDivider} />
              <View style={styles.walletRow}>
                <Text style={styles.keyGlyph}>🔑</Text>
                <Text style={styles.walletValue}>{keysState.keys}</Text>
              </View>
            </View>
          </View>

          <View style={styles.statusPill} pointerEvents="none">
            <Text numberOfLines={1} style={styles.statusText}>
              {statusBanner}
            </Text>
          </View>

          <View style={styles.bottomHud}>
            <View style={styles.timePanel}>
              <Text style={styles.controlCaption}>الوقت</Text>
              <Text style={styles.timeValue}>{formatElapsedTime(elapsedSeconds)}</Text>
            </View>

            <TouchableOpacity
              accessibilityLabel={`تغيير الصوت، الوضع الحالي: ${audioButtonLabel}`}
              activeOpacity={0.78}
              onPress={cycleAudioMode}
              style={[styles.controlButton, audioMode === "muted" && styles.mutedButton]}
            >
              <Text style={styles.controlIcon}>♫</Text>
              <Text style={styles.controlButtonText}>{audioButtonLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityLabel="فتح متجر الشخصيات"
              activeOpacity={0.78}
              onPress={openShop}
              style={[styles.controlButton, styles.shopButton]}
            >
              <Text style={styles.controlIcon}>✦</Text>
              <Text style={styles.controlButtonText}>المتجر</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isPaused && !shopVisible && !reviveModalVisible && (
          <View style={styles.pauseOverlay}>
            <View style={styles.pauseCard}>
              <Text style={styles.pauseEyebrow}>استراحة قصيرة</Text>
              <Text style={styles.pauseTitle}>السباق متوقف</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={resumeRun}
                style={styles.resumeButton}
              >
                <Text style={styles.resumeButtonText}>كمّل الجري</Text>
              </TouchableOpacity>
              <View style={styles.pauseActions}>
                <TouchableOpacity onPress={openShop} style={styles.pauseSecondaryButton}>
                  <Text style={styles.pauseSecondaryText}>المتجر</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={cycleAudioMode} style={styles.pauseSecondaryButton}>
                  <Text style={styles.pauseSecondaryText}>{audioButtonLabel}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>

      <CartoonSplashLoader visible={isSplashVisible} />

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
    backgroundColor: "#56D4ED",
  },
  gameStage: {
    flex: 1,
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#56D4ED",
  },
  hudLayer: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  topHud: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  pauseButton: {
    width: 50,
    height: 52,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: "#E6F8FF",
    backgroundColor: "#3C9ABF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#14213A",
    shadowOpacity: 0.35,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 7,
  },
  pauseGlyph: {
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "900",
    textShadowColor: "#1E5072",
    textShadowRadius: 3,
  },
  scorePanel: {
    minWidth: 108,
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: "#52617A",
    backgroundColor: "#17253FEF",
    shadowColor: "#10172A",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 7,
  },
  starBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6C440",
    borderWidth: 2,
    borderColor: "#FFE898",
  },
  starGlyph: {
    color: "#FFF8C8",
    fontSize: 24,
    lineHeight: 27,
    textShadowColor: "#B26B1A",
    textShadowRadius: 3,
  },
  scoreTextGroup: {
    flex: 1,
    alignItems: "flex-start",
  },
  scoreCaption: {
    color: "#FFE16A",
    fontSize: 9,
    fontWeight: "900",
  },
  scoreValue: {
    color: "#FFFFFF",
    fontSize: 19,
    lineHeight: 21,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  walletPanel: {
    minWidth: 72,
    height: 52,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#52617A",
    backgroundColor: "#17253FEF",
    gap: 3,
    shadowColor: "#10172A",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 7,
  },
  walletRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 7,
  },
  walletGlyph: {
    color: "#FFD04B",
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 18,
  },
  keyGlyph: {
    color: "#F4C858",
    fontSize: 14,
    fontWeight: "900",
  },
  walletValue: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  walletDivider: {
    height: 1,
    backgroundColor: "#FFFFFF25",
  },
  statusPill: {
    position: "absolute",
    top: 73,
    alignSelf: "center",
    maxWidth: "86%",
    backgroundColor: "#14233FCA",
    borderWidth: 1,
    borderColor: "#FFFFFF42",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
  },
  statusText: {
    color: "#FFF8DC",
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
  },
  bottomHud: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 7,
  },
  timePanel: {
    minWidth: 72,
    height: 46,
    paddingHorizontal: 9,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FFFFFF68",
    backgroundColor: "#16223DDA",
  },
  controlCaption: {
    color: "#CDECF3",
    fontSize: 8,
    fontWeight: "800",
  },
  timeValue: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  controlButton: {
    minWidth: 74,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 9,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: "#E7F9FF",
    backgroundColor: "#2789A9E8",
    shadowColor: "#172335",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  mutedButton: {
    backgroundColor: "#4D5B6BE8",
  },
  shopButton: {
    backgroundColor: "#C7477EEB",
    borderColor: "#FFE1ED",
  },
  controlIcon: {
    color: "#FFE17A",
    fontSize: 17,
    lineHeight: 20,
    fontWeight: "900",
  },
  controlButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },
  pauseOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#10182BC9",
  },
  pauseCard: {
    width: "100%",
    maxWidth: 330,
    alignItems: "center",
    padding: 23,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#FFE17A",
    backgroundColor: "#182642F5",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  pauseEyebrow: {
    color: "#77E4E4",
    fontSize: 11,
    fontWeight: "900",
  },
  pauseTitle: {
    marginTop: 4,
    marginBottom: 20,
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
  },
  resumeButton: {
    minWidth: 190,
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 16,
    backgroundColor: "#1CA88E",
    borderWidth: 2,
    borderColor: "#BAFFE5",
  },
  resumeButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
  },
  pauseActions: {
    width: "100%",
    flexDirection: "row",
    gap: 9,
    marginTop: 12,
  },
  pauseSecondaryButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#FFFFFF47",
    backgroundColor: "#FFFFFF14",
  },
  pauseSecondaryText: {
    color: "#EAF7FF",
    fontSize: 12,
    fontWeight: "800",
  },
});
