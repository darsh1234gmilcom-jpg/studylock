export type HistoryQuestionType = "mcq" | "essay";

export const CHARACTER_PRICE_POINTS = 1500;
export const DAILY_BONUS_POINTS = 500;

export interface HistoryQuestion {
  id: string;
  type: HistoryQuestionType;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  answer: string;
}

export const HISTORY_QUESTIONS: HistoryQuestion[] = [
  {
    id: "hq-1",
    type: "mcq",
    prompt: `من هو القائد الذي فتح مصر سنة 640م / 19هـ؟`,
    options: [
      `عمرو بن العاص`,
      `خالد بن الوليد`,
      `طارق بن زياد`,
      `سعد بن أبي وقاص`,
    ],
    correctIndex: 0,
    answer: `عمرو بن العاص`,
  },
  {
    id: "hq-2",
    type: "mcq",
    prompt: `ما المدينة التي بناها جوهر الصقلي لتكون عاصمة للدولة الفاطمية في مصر؟`,
    options: [`الإسكندرية`, `القاهرة`, `الفسطاط`, `دمياط`],
    correctIndex: 1,
    answer: `القاهرة`,
  },
  {
    id: "hq-3",
    type: "mcq",
    prompt: `ما الأثر الذي ساعد في فك رموز الكتابة المصرية القديمة؟`,
    options: [`حجر رشيد`, `حجر باليرمو`, `مسلة الأقصر`, `لوحة نعرمر`],
    correctIndex: 0,
    answer: `حجر رشيد`,
  },
  {
    id: "hq-4",
    type: "essay",
    prompt: `بم تفسر: قيام الثورة الاجتماعية في عهد الملك بيبي الثاني؟`,
    answer: `بسبب ضعف سلطة الملك وزيادة نفوذ حكام الأقاليم وكثرة المظالم والضرائب.`,
  },
];

export function evaluateHistoryEssayAnswer(
  userAnswer: string,
  expectedAnswer: string,
): boolean {
  const normalizedUser = userAnswer.trim().toLowerCase();
  if (!normalizedUser) return false;

  const keywords = expectedAnswer
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3);

  if (keywords.length === 0) return true;

  const matched = keywords.filter((kw) => normalizedUser.includes(kw.toLowerCase()));
  return matched.length >= Math.min(2, keywords.length);
}
