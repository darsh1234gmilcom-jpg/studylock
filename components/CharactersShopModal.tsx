import React, { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { CartoonRunnerArt } from "./game/CartoonRunnerArt";
import {
  canClaimDailyBonus,
  canStartCharacterPurchase,
  completeCharacterPurchaseAfterQuiz,
  PlayerShopState,
  RUNNER_CHARACTERS,
  RunnerCharacter,
  selectOwnedCharacter,
} from "../lib/charactersShop";
import {
  CHARACTER_PRICE_POINTS,
  DAILY_BONUS_POINTS,
} from "../lib/historyQuizGate";
import { HistoryQuizModal } from "./HistoryQuizModal";

interface CharactersShopModalProps {
  visible: boolean;
  shopState: PlayerShopState;
  onClose: () => void;
  onUpdateShopState: (nextState: PlayerShopState) => void;
}

export const CharactersShopModal: React.FC<CharactersShopModalProps> = ({
  visible,
  shopState,
  onClose,
  onUpdateShopState,
}) => {
  const [pendingCharacter, setPendingCharacter] = useState<RunnerCharacter | null>(null);
  const [quizVisible, setQuizVisible] = useState<boolean>(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const dailyBonusAvailable = canClaimDailyBonus(shopState);

  const handleClaimDailyBonus = () => {
    if (!dailyBonusAvailable) {
      setBannerMessage("تم استلام الهدية اليومية (500 نقطة) بالفعل اليوم؛ عد غداً للمزيد.");
      return;
    }

    const updated: PlayerShopState = {
      ...shopState,
      points: shopState.points + DAILY_BONUS_POINTS,
      lastDailyBonusDate: new Date().toISOString().slice(0, 10),
    };
    onUpdateShopState(updated);
    setBannerMessage(`مبروك! حصلت على هدية يومية بقيمة ${DAILY_BONUS_POINTS} نقطة.`);
  };

  const handleCharacterAction = (character: RunnerCharacter) => {
    setBannerMessage(null);
    const isOwned = shopState.ownedCharacterIds.includes(character.id);

    if (isOwned) {
      onUpdateShopState(selectOwnedCharacter(shopState, character.id));
      setBannerMessage(`تم اختيار شخصية "${character.name}" للركض.`);
      return;
    }

    if (!canStartCharacterPurchase(shopState, character.id)) {
      setBannerMessage(
        `تحتاج إلى ${character.price} نقطة لشراء "${character.name}" (رصيدك الحالي: ${shopState.points}).`
      );
      return;
    }

    setPendingCharacter(character);
    setQuizVisible(true);
  };

  const handleQuizPassed = () => {
    if (!pendingCharacter) return;

    const result = completeCharacterPurchaseAfterQuiz(
      shopState,
      pendingCharacter.id,
      true
    );

    setQuizVisible(false);

    if (result.ok) {
      onUpdateShopState(result.state);
      setBannerMessage(
        `تم شراء وتفعيل شخصية "${pendingCharacter.name}" بنجاح بعد اجتياز 3 أسئلة التاريخ!`
      );
    } else if (result.reason) {
      setBannerMessage(result.reason);
    }

    setPendingCharacter(null);
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>متجر الشخصيات (20 شخصية)</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={styles.closeText}>إغلاق</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.pointsPill}>
                <Text style={styles.pointsText}>نقاطك: {shopState.points}</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.bonusBtn,
                  !dailyBonusAvailable && styles.bonusBtnDisabled,
                ]}
                onPress={handleClaimDailyBonus}
              >
                <Text style={styles.bonusBtnText}>
                  {dailyBonusAvailable
                    ? `هدية يومية (+${DAILY_BONUS_POINTS})`
                    : "تم أخذ هدية اليوم"}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.ruleHint}>
              سعر الشخصية: {CHARACTER_PRICE_POINTS} نقطة + إجابة 3 أسئلة تاريخ صحيحة أثناء الشراء.
            </Text>

            {bannerMessage ? (
              <View style={styles.bannerBox}>
                <Text style={styles.bannerText}>{bannerMessage}</Text>
              </View>
            ) : null}

            <ScrollView contentContainerStyle={styles.grid}>
              {RUNNER_CHARACTERS.map((character, index) => {
                const owned = shopState.ownedCharacterIds.includes(character.id);
                const selected = shopState.selectedCharacterId === character.id;

                return (
                  <View key={character.id} style={styles.card}>
                    <View
                      style={[
                        styles.avatarCircle,
                        { backgroundColor: `${character.accentColor}33` },
                      ]}
                    >
                      <CartoonRunnerArt character={character} size={66} />
                      <View style={styles.avatarNumber}>
                        <Text style={styles.avatarIndex}>#{index + 1}</Text>
                      </View>
                    </View>

                    <Text style={styles.charName} numberOfLines={1}>
                      {character.name}
                    </Text>
                    <Text style={styles.charTheme} numberOfLines={1}>
                      {character.themeTitle}
                    </Text>

                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        selected
                          ? styles.selectedBtn
                          : owned
                          ? styles.ownedBtn
                          : styles.buyBtn,
                      ]}
                      onPress={() => handleCharacterAction(character)}
                    >
                      <Text style={styles.actionText}>
                        {selected
                          ? "مُختارة"
                          : owned
                          ? "اختيار"
                          : `${character.price} نقطة`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <HistoryQuizModal
        visible={quizVisible}
        targetCharacterName={pendingCharacter?.name ?? ""}
        onClose={() => {
          setQuizVisible(false);
          setPendingCharacter(null);
        }}
        onPassed={handleQuizPassed}
      />
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#F9FAFB",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },
  closeBtn: {
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  closeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
  },
  statsRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  pointsPill: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  pointsText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#92400E",
  },
  bonusBtn: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  bonusBtnDisabled: {
    backgroundColor: "#9CA3AF",
  },
  bonusBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  ruleHint: {
    fontSize: 12,
    color: "#4B5563",
    textAlign: "right",
    marginBottom: 10,
  },
  bannerBox: {
    backgroundColor: "#DBEAFE",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  bannerText: {
    color: "#1E3A8A",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "right",
  },
  grid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingBottom: 24,
  },
  card: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  avatarCircle: {
    width: 88,
    height: 112,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#FFFFFFAA",
  },
  avatarNumber: {
    position: "absolute",
    top: 5,
    right: 5,
    backgroundColor: "#111827CC",
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  avatarIndex: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
  },
  charName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 2,
  },
  charTheme: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 10,
  },
  actionBtn: {
    width: "100%",
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  buyBtn: {
    backgroundColor: "#2563EB",
  },
  ownedBtn: {
    backgroundColor: "#0D9488",
  },
  selectedBtn: {
    backgroundColor: "#16A34A",
  },
  actionText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
});
