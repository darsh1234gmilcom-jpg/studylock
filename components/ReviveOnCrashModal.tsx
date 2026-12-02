import React, { useEffect, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface ReviveQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
}

const REVIVE_QUESTIONS: ReviveQuestion[] = [
  {
    prompt: "من هو القائد الذي فتح مصر سنة 640م / 19هـ؟",
    options: ["عمرو بن العاص", "خالد بن الوليد", "طارق بن زياد", "سعد بن أبي وقاص"],
    correctIndex: 0,
  },
  {
    prompt: "أي مدينة بناها جوهر الصقلي لتكون عاصمة للدولة الفاطمية في مصر؟",
    options: ["الإسكندرية", "القاهرة", "الفسطاط", "دمياط"],
    correctIndex: 1,
  },
  {
    prompt: "ما اسم الحجر الشهير الذي ساعد في فك رموز الكتابة المصرية القديمة؟",
    options: ["حجر رشيد", "حجر باليرمو", "مسلة الأقصر", "تاج توت عنخ آمون"],
    correctIndex: 0,
  },
];

interface ReviveOnCrashModalProps {
  visible: boolean;
  keysCount: number;
  reviveKeyCost: number;
  canReviveWithKeys: boolean;
  onRevivedByAnswer: () => void;
  onRevivedByKeys: () => void;
  onGiveUpRun: () => void;
}

export const ReviveOnCrashModal: React.FC<ReviveOnCrashModalProps> = ({
  visible,
  keysCount,
  reviveKeyCost,
  canReviveWithKeys,
  onRevivedByAnswer,
  onRevivedByKeys,
  onGiveUpRun,
}) => {
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(15);
  const [quizOpen, setQuizOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [previousVisible, setPreviousVisible] = useState(visible);
  if (visible !== previousVisible) {
    setPreviousVisible(visible);
    if (visible) {
      setQuestionIndex((prev) => (prev + 1) % REVIVE_QUESTIONS.length);
    } else {
      setQuizOpen(false);
      setFeedback(null);
      setSecondsLeft(15);
    }
  }

  useEffect(() => {
    if (!visible || !quizOpen) return;
    const timer = setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        setFeedback("انتهى الوقت! يمكنك المحاولة بالمفاتيح أو بدء جولة جديدة.");
        setQuizOpen(false);
      } else {
        setSecondsLeft((prev) => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [visible, quizOpen, secondsLeft]);

  const currentQuestion = REVIVE_QUESTIONS[questionIndex] ?? REVIVE_QUESTIONS[0];

  const handleStartQuiz = () => {
    setFeedback(null);
    setSecondsLeft(15);
    setQuizOpen(true);
  };

  const handleSelectOption = (idx: number) => {
    if (!quizOpen) return;
    if (idx === currentQuestion.correctIndex) {
      setQuizOpen(false);
      onRevivedByAnswer();
    } else {
      setFeedback("إجابة غير صحيحة! جرّب بالمفاتيح أو ابدأ جولة جديدة.");
      setQuizOpen(false);
    }
  };

  const timerColor =
    secondsLeft > 8 ? "#16A34A" : secondsLeft > 4 ? "#D97706" : "#DC2626";

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>اصطدام في الملاهي!</Text>
          <Text style={styles.subtitle}>
            اختر طريقة للرجوع واستكمال الجري في نفس المكان:
          </Text>

          {!quizOpen ? (
            <>
              <TouchableOpacity style={styles.quizBtn} onPress={handleStartQuiz}>
                <Text style={styles.btnText}>رجوع بسؤال تاريخ (15 ثانية)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.keyBtn, !canReviveWithKeys && styles.disabledBtn]}
                disabled={!canReviveWithKeys}
                onPress={onRevivedByKeys}
              >
                <Text style={styles.btnText}>
                  {canReviveWithKeys
                    ? `رجوع بـ ${reviveKeyCost} مفتاح (متاح: ${keysCount})`
                    : `مفاتيح غير كافية (مطلوب ${reviveKeyCost}، لديك ${keysCount})`}
                </Text>
              </TouchableOpacity>

              {feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}

              <TouchableOpacity style={styles.giveUpBtn} onPress={onGiveUpRun}>
                <Text style={styles.giveUpText}>بدء جولة جديدة</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.quizBox}>
              <Text style={[styles.timerText, { color: timerColor }]}>
                الوقت المتبقي: {secondsLeft} ثانية
              </Text>
              <Text style={styles.questionText}>{currentQuestion.prompt}</Text>

              {currentQuestion.options.map((opt, idx) => (
                <TouchableOpacity
                  key={opt}
                  style={styles.optionBtn}
                  onPress={() => handleSelectOption(idx)}
                >
                  <Text style={styles.optionText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 390,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111827",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 14,
  },
  quizBtn: {
    backgroundColor: "#2563EB",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  keyBtn: {
    backgroundColor: "#059669",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  disabledBtn: {
    backgroundColor: "#9CA3AF",
  },
  btnText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },
  feedbackText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },
  giveUpBtn: {
    paddingVertical: 10,
    alignItems: "center",
  },
  giveUpText: {
    color: "#374151",
    fontWeight: "700",
    fontSize: 13,
  },
  quizBox: {
    gap: 8,
  },
  timerText: {
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
  questionText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    textAlign: "right",
    marginBottom: 4,
  },
  optionBtn: {
    backgroundColor: "#F3F4F6",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  optionText: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
  },
});
    
