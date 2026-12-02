import React, { useEffect, useMemo, useState } from "react";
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

export const Mo7dyAmusementScreen: React.FC = () => {
  const [isSplashVisible, setIsSplashVisible] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [shopVisible, setShopVisible] = useState<boolean>(false);
  const [reviveModalVisible, setReviveModalVisible] = useState<boolean>(false);

  const [shopState, setShopState] = useState<PlayerShopState>(DEFAULT_SHOP_STATE);
  const [keysState, setKeysState] = useState<PlayerKeysAndRunState>(DEFAULT_KEYS_STATE);
  const [statusBanner, setStatusBanner] = useState<string>(
    "اسحب لليمين أو اليسار أو للأعلى للقفز في ملاهي Mo7dy!"
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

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
          <Text style={styles.statLabel}>المفاتيح</Text>
          <Text style={styles.statValue}>{keysState.keys}</Text>
        </View>

        <TouchableOpacity style={styles.shopTrigger} onPress={openShop}>
          <Text style={styles.shopTriggerText}>المتجر (20)</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.bannerText}>{statusBanner}</Text>

      <AmusementRunnerCanvas
        isRunning={isRunning && !shopVisible && !reviveModalVisible}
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
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  topHud: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#FDE68A",
    alignItems: "center",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#111827",
  },
  shopTrigger: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  shopTriggerText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#92400E",
    textAlign: "center",
    marginBottom: 8,
  },
});
