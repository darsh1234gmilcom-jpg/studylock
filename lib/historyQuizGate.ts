export type QuestionType = "complete" | "tf" | "essay";

export interface HistoryQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  answer: string; // يُستخدم للتحقق فقط ولا يُعرض للاعب أثناء الإجابة
  acceptedKeywords: string[];
}

export const QUESTION_TIME_LIMIT_SECONDS = 15;
export const REQUIRED_CORRECT_ANSWERS = 3;
export const CHARACTER_PRICE_POINTS = 1500;
export const DAILY_BONUS_POINTS = 500;

export function getTimerColor(remainingSeconds: number): "green" | "yellow" | "red" {
  if (remainingSeconds > 10) return "green";
  if (remainingSeconds > 5) return "yellow";
  return "red";
}

export const HISTORY_QUESTIONS_BANK: HistoryQuestion[] = [
  // أكمل (1 - 16)
  {
    id: "comp-1",
    type: "complete",
    prompt: "تُعد ............ المصدر الأساسي لدراسة الحضارات.",
    answer: "الآثار",
    acceptedKeywords: ["الآثار", "الاثار"],
  },
  {
    id: "comp-2",
    type: "complete",
    prompt: "قضى ............ على الفوضى التي سادت البلاد بعد عصر إخناتون.",
    answer: "حور محب",
    acceptedKeywords: ["حور محب", "حورمحب"],
  },
  {
    id: "comp-3",
    type: "complete",
    prompt: "كان صيد ............ يمثل مصدراً أساسياً من مصادر الغذاء خاصة بالطبقات الفقيرة.",
    answer: "الأسماك",
    acceptedKeywords: ["الأسماك", "الاسماك", "السمك"],
  },
  {
    id: "comp-4",
    type: "complete",
    prompt: "أُقيم أول مركز للبحث العلمي في التاريخ في جامعة ............",
    answer: "أون",
    acceptedKeywords: ["أون", "اون"],
  },
  {
    id: "comp-5",
    type: "complete",
    prompt: "انتشرت نصوص التوابيت في مصر أوائل ............",
    answer: "الدولة الوسطى",
    acceptedKeywords: ["الدولة الوسطى", "الوسطى"],
  },
  {
    id: "comp-6",
    type: "complete",
    prompt: "تميزت العصور الوسطى بـ ............",
    answer: "قيام نظام الإقطاع",
    acceptedKeywords: ["الإقطاع", "الاقطاع", "نظام الإقطاع", "نظام الاقطاع"],
  },
  {
    id: "comp-7",
    type: "complete",
    prompt: "بدأت العصور التاريخية منذ اختراع الإنسان ............",
    answer: "الكتابة",
    acceptedKeywords: ["الكتابة", "الكتابه"],
  },
  {
    id: "comp-8",
    type: "complete",
    prompt: "يُعد ............ أول مؤرخ مصري قديم حاول كتابة تاريخ مصر.",
    answer: "مانيتون السمنودي",
    acceptedKeywords: ["مانيتون", "مانيتون السمنودي"],
  },
  {
    id: "comp-9",
    type: "complete",
    prompt: "استورد المصريون القدماء خشب الأبنوس من ............",
    answer: "النوبة",
    acceptedKeywords: ["النوبة", "النوبه"],
  },
  {
    id: "comp-10",
    type: "complete",
    prompt: "ظهر منصب الوزير في عصر الدولة ............",
    answer: "القديمة",
    acceptedKeywords: ["القديمة", "القديمه"],
  },
  {
    id: "comp-11",
    type: "complete",
    prompt: "يُعد ............ من الأعياد القومية عند القدماء المصريين.",
    answer: "عيد الحصاد",
    acceptedKeywords: ["عيد الحصاد", "الحصاد", "عيد الفيضان", "الفيضان", "عيد البذر", "البذر"],
  },
  {
    id: "comp-12",
    type: "complete",
    prompt: "تناول الأدب ............ آراء الأدباء في أعمال الملوك.",
    answer: "السياسي",
    acceptedKeywords: ["السياسي", "سياسي"],
  },
  {
    id: "comp-13",
    type: "complete",
    prompt: "ألف ملحمة الإلياذة والأوديسة: ............",
    answer: "هوميروس",
    acceptedKeywords: ["هوميروس"],
  },
  {
    id: "comp-14",
    type: "complete",
    prompt: "قام بتوحيد القطرين البحري والقبلي وأسس أول أسرة حاكمة فرعونية: ............",
    answer: "نعرمر (مينا)",
    acceptedKeywords: ["نعرمر", "مينا"],
  },
  {
    id: "comp-15",
    type: "complete",
    prompt: "كانت تعمل كاتبة في مصر الفرعونية: ............",
    answer: "مريت آتون",
    acceptedKeywords: ["مريت آتون", "مريت اتون"],
  },
  {
    id: "comp-16",
    type: "complete",
    prompt: "نقل العاصمة من طيبة إلى أخيتاتون: ............",
    answer: "إخناتون",
    acceptedKeywords: ["إخناتون", "اخناتون"],
  },

  // صح وخطأ (1 - 4)
  {
    id: "tf-1",
    type: "tf",
    prompt: "ضع علامة صح أو خطأ: دراسة التاريخ تزيد من حدة التعصب.",
    answer: "خطأ",
    acceptedKeywords: ["خطأ", "خطا", "غلط", "false", "x"],
  },
  {
    id: "tf-2",
    type: "tf",
    prompt: "ضع علامة صح أو خطأ: كان لموقع مصر أثره في قيام الحضارة المصرية القديمة.",
    answer: "صح",
    acceptedKeywords: ["صح", "صحيح", "true"],
  },
  {
    id: "tf-3",
    type: "tf",
    prompt: "ضع علامة صح أو خطأ: قسّم المؤرخ المصري هيرودوت تاريخ مصر الفرعونية إلى ثلاث وثلاثين أسرة حاكمة.",
    answer: "خطأ",
    acceptedKeywords: ["خطأ", "خطا", "غلط", "false", "x"],
  },
  {
    id: "tf-4",
    type: "tf",
    prompt: "ضع علامة صح أو خطأ: وصلت كفاءة الصانع المصري إلى حد الإتقان.",
    answer: "صح",
    acceptedKeywords: ["صح", "صحيح", "true"],
  },

  // مقالية (1 - 10)
  {
    id: "essay-1",
    type: "essay",
    prompt: "ما النتائج المترتبة على تعدد وسائل النقل البري والبحري في مصر القديمة؟",
    answer: "تنشيط حركة التجارة الداخلية والخارجية وسهولة التنقل والاتصال بين أقاليم مصر والبلاد المجاورة.",
    acceptedKeywords: ["التجارة", "التنقل", "الاتصال", "الداخلية", "الخارجية"],
  },
  {
    id: "essay-2",
    type: "essay",
    prompt: "ما النتائج المترتبة على وفرة الصخور والمعادن عند المصريين القدماء؟",
    answer: "استخراجها واستخدامها في بناء الأهرامات والمعابد وصناعة التماثيل والحلي والأدوات المختلفة.",
    acceptedKeywords: ["الأهرامات", "المعابد", "التماثيل", "الحلي", "الأدوات", "الصناعة", "البناء"],
  },
  {
    id: "essay-3",
    type: "essay",
    prompt: "بم تفسر: كانت الأوستراكا تُستخدم في مختلف أشكال الحياة اليومية؟",
    answer: "لأنها كانت متوفرة وسهلة الحصول عليها وغير مكلفة مقارنة بورق البردي، فاستُخدمت في التدريب على الكتابة والإيصالات والخطابات.",
    acceptedKeywords: ["متوفرة", "غير مكلفة", "رخيصة", "البردي", "الكتابة", "الإيصالات", "الخطابات"],
  },
  {
    id: "essay-4",
    type: "essay",
    prompt: "بم تفسر: تسمية عصر الدولة الوسطى بعصر الرخاء الاقتصادي؟",
    answer: "لاهتمام الملوك بالمشروعات الاقتصادية كالري والزراعة والتجارة والصناعة واستغلال الموارد مما أدى لازدهار أحوال البلاد.",
    acceptedKeywords: ["الري", "الزراعة", "التجارة", "الصناعة", "المشروعات", "الاقتصادية", "ازدهار"],
  },
  {
    id: "essay-5",
    type: "essay",
    prompt: "بم تفسر: قيام الثورة الاجتماعية في عهد الملك بيبي الثاني؟",
    answer: "بسبب ضعف سلطة الملك وزيادة نفوذ حكام الأقاليم وانتشار الظلم وسوء الأحوال الاقتصادية والاجتماعية.",
    acceptedKeywords: ["ضعف", "حكام الأقاليم", "الظلم", "الاقتصادية", "الاجتماعية"],
  },
  {
    id: "essay-6",
    type: "essay",
    prompt: "قارن بين معركة قادش عام 1274 ق.م ومعركة مجدو عام 1479 ق.م من حيث النتائج.",
    answer: "قادش أدت إلى عقد أول معاهدة سلام في التاريخ بين رمسيس الثاني والحيثيين؛ ومجدو أدت إلى انتصار تحتمس الثالث وتأمين حدود مصر وتثبيت نفوذها في آسيا.",
    acceptedKeywords: ["معاهدة سلام", "رمسيس", "الحيثيين", "تحتمس", "مجدو", "قادش", "آسيا"],
  },
  {
    id: "essay-7",
    type: "essay",
    prompt: "ما الدور الاقتصادي والديني للمرأة في مصر القديمة؟",
    answer: "اقتصادياً شاركت في الزراعة والبيع والشراء والميراث والتصرف في أموالها؛ ودينياً كان لها مكانة مقدسة وشاركت في بعض الطقوس والشعائر.",
    acceptedKeywords: ["الزراعة", "البيع", "الشراء", "الميراث", "الديني", "الشعائر", "الطقوس"],
  },
  {
    id: "essay-8",
    type: "essay",
    prompt: "ما النتائج المترتبة على مناخ مصر الجاف واختلاف درجة حرارة الفصول الأربعة؟",
    answer: "حفظ الآثار والمواد العضوية من التلف لفترات طويلة وتنوع المحاصيل الزراعية والأنشطة اليومية.",
    acceptedKeywords: ["حفظ الآثار", "التلف", "المحاصيل", "الزراعية", "الفصول"],
  },
  {
    id: "essay-9",
    type: "essay",
    prompt: "ما النتائج المترتبة على براعة المصريين القدماء في القواعد والنظريات الهندسية؟",
    answer: "تشييد المباني الضخمة والمنشآت الهندسية الدقيقة كالأهرامات والمعابد والسدود وتقسيم الأراضي الزراعية بدقة.",
    acceptedKeywords: ["الأهرامات", "المعابد", "السدود", "الهندسية", "تقسيم الأراضي", "المباني"],
  },
  {
    id: "essay-10",
    type: "essay",
    prompt: "ما النتائج المترتبة على الموقع الجغرافي المتميز لمصر؟",
    answer: "جعلها همزة وصل بين القارات ونقطة التقاء للحضارات وسهّل نشاط التجارة والتواصل الثقافي.",
    acceptedKeywords: ["القارات", "الحضارات", "التجارة", "التواصل", "الموقع"],
  },
];

function normalizeArabicText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/\s+/g, " ");
}

export function pickThreeRandomQuestions(): HistoryQuestion[] {
  const pool = [...HISTORY_QUESTIONS_BANK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, REQUIRED_CORRECT_ANSWERS);
}

export function evaluateQuestionAnswer(question: HistoryQuestion, userAnswer: string): boolean {
  const cleanedUser = normalizeArabicText(userAnswer);
  if (!cleanedUser) return false;

  if (question.type === "tf") {
    return question.acceptedKeywords.some((kw) => cleanedUser === normalizeArabicText(kw));
  }

  if (question.type === "complete") {
    return question.acceptedKeywords.some((kw) => cleanedUser.includes(normalizeArabicText(kw)));
  }

  // في الأسئلة المقالية: يُشترط ذكر كلمتين مفتاحيتين صحيحتين على الأقل من المنهج
  let matchedCount = 0;
  for (const kw of question.acceptedKeywords) {
    if (cleanedUser.includes(normalizeArabicText(kw))) {
      matchedCount += 1;
    }
  }
  return matchedCount >= 2;
  }
  
