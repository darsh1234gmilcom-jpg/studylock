import React, { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export interface HistoryQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export const HISTORY_QUIZ_QUESTIONS: HistoryQuizQuestion[] = [
  {
    id: "q1",
    question: "من هو القائد الذي فتح مصر سنة 640م / 19هـ؟",
    options: ["عمرو بن العاص", "خالد بن الوليد", "طارق بن زياد", "سعد بن أبي وقاص"],
    correctIndex: 0,
  },
  {
    id: "q2",
    question: "ما هي المدينة التي بناها جوهر الصقلي لتكون عاصمة للدولة الفاطمية في مصر؟",
    options: ["الإسكندرية", "القاهرة", "الفسطاط", "رشيد"],
    correctIndex: 1,
  },
  {
    id: "q3",
    question: "ما اسم الحجر الشهير الذي ساعد في فك رموز الكتابة المصرية القديمة؟",
    options: ["حجر رشيد", "حجر باليرمو", "مسلة الكرنك", "لوحة نعرمر"],
    correctIndex: 0,
  },
  {
    id: "q4",
    question: "في أي عصر بُنيت أهرامات الجيزة الكبرى؟",
    options: ["الدولة القديمة", "الدولة الوسطى", "العصر البطلمي", "العصر المملوكي"],
    correctIndex: 0,
  },
  {
    id: "q5",
    question: "من هو مؤسس الدولة الطولونية في مصر؟",
    options: ["أحمد بن طولون", "محمد بن طغج الإخشيد", "صلاح الدين الأيوبي", "الظاهر بيبرس"],
    correctIndex: 0,
  },
];

interface HistoryQuizModalProps {
  visible: boolean;
  targetCharacterName?: string;
  requiredCorrectAnswers?: number;
  onPassed: () => void;
  onClose: () => void;
}

export const HistoryQuizModal: React.FC<HistoryQuizModalProps> = ({
  visible,
  targetCharacterName = "الشخصية الجديدة",
  requiredCorrectAnswers = 3,
  onPassed,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      {visible ? (
        <HistoryQuizContent
          targetCharacterName={targetCharacterName}
          requiredCorrectAnswers={requiredCorrectAnswers}
          onPassed={onPassed}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
};

const HistoryQuizContent: React.FC<
  Omit<HistoryQuizModalProps, "visible">
> = ({ targetCharacterName, requiredCorrectAnswers = 3, onPassed, onClose }) => {
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentQuestion =
    HISTORY_QUIZ_QUESTIONS[currentIdx] ?? HISTORY_QUIZ_QUESTIONS[0];

  const handleAnswer = (optionIdx: number) => {
    if (optionIdx === currentQuestion.correctIndex) {
      const nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      setFeedback("إجابة صحيحة!");

      if (nextCorrect >= requiredCorrectAnswers) {
        onPassed();
        return;
      }

      setCurrentIdx((prev) => (prev + 1) % HISTORY_QUIZ_QUESTIONS.length);
    } else {
      setFeedback("إجابة غير صحيحة، حاول في السؤال التالي.");
      setCurrentIdx((prev) => (prev + 1) % HISTORY_QUIZ_QUESTIONS.length);
    }
  };

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.title}>اختبار التاريخ لفتح {targetCharacterName}</Text>
        <Text style={styles.progress}>
          الإجابات الصحيحة: {correctCount} / {requiredCorrectAnswers}
        </Text>

        <Text style={styles.question}>{currentQuestion.question}</Text>

        <View style={styles.optionsList}>
          {currentQuestion.options.map((opt, idx) => (
            <TouchableOpacity
              key={`${currentQuestion.id}-${idx}`}
              style={styles.optionBtn}
              onPress={() => handleAnswer(idx)}
            >
              <Text style={styles.optionText}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>إغلاق</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    maxWidth: 400,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    color: "#111827",
    textAlign: "center",
    marginBottom: 4,
  },
  progress: {
    fontSize: 12,
    fontWeight: "800",
    color: "#2563EB",
    textAlign: "center",
    marginBottom: 12,
  },
  question: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
    textAlign: "right",
    marginBottom: 12,
  },
  optionsList: {
    gap: 8,
  },
  optionBtn: {
    backgroundColor: "#F3F4F6",
    paddingVertical: 11,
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
  feedback: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "800",
    color: "#059669",
    textAlign: "center",
  },
  closeBtn: {
    marginTop: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  closeText: {
    color: "#4B5563",
    fontWeight: "700",
    fontSize: 13,
  },
});
  
