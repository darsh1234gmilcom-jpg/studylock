import { CHARACTER_PRICE_POINTS, DAILY_BONUS_POINTS } from "./historyQuizGate";

export interface RunnerCharacter {
  id: string;
  name: string;
  themeTitle: string;
  price: number;
  accentColor: string;
  isDefaultUnlocked?: boolean;
}

export interface PlayerShopState {
  points: number;
  ownedCharacterIds: string[];
  selectedCharacterId: string;
  lastDailyBonusDate: string | null; // YYYY-MM-DD
}

export const RUNNER_CHARACTERS: RunnerCharacter[] = [
  { id: "char-01", name: "مؤدب الملاهي", themeTitle: "كلاسيك بارك", price: 0, accentColor: "#FF6B35", isDefaultUnlocked: true },
  { id: "char-02", name: "فارس الأفعوانية", themeTitle: "رولر كوستر", price: CHARACTER_PRICE_POINTS, accentColor: "#E63946" },
  { id: "char-03", name: "بطل الدوامة", themeTitle: "كاروسيل ذهبي", price: CHARACTER_PRICE_POINTS, accentColor: "#F4A261" },
  { id: "char-04", name: "ساحر التذاكر", themeTitle: "عجلة فيريس", price: CHARACTER_PRICE_POINTS, accentColor: "#2A9D8F" },
  { id: "char-05", name: "عدّاء الفشار", themeTitle: "ركن التسالي", price: CHARACTER_PRICE_POINTS, accentColor: "#FFB703" },
  { id: "char-06", name: "نجم البالونات", themeTitle: "سماء الملاهي", price: CHARACTER_PRICE_POINTS, accentColor: "#FB8500" },
  { id: "char-07", name: "متسابق السيارات", themeTitle: "حلبة التصادم", price: CHARACTER_PRICE_POINTS, accentColor: "#3A86FF" },
  { id: "char-08", name: "أمير السيرك", themeTitle: "خيمة العروض", price: CHARACTER_PRICE_POINTS, accentColor: "#8338EC" },
  { id: "char-09", name: "حارس البوابة", themeTitle: "مدخل الملاهي", price: CHARACTER_PRICE_POINTS, accentColor: "#FF006E" },
  { id: "char-10", name: "رحالة التاريخ", themeTitle: "زمن الفراعنة", price: CHARACTER_PRICE_POINTS, accentColor: "#D97706" },
  { id: "char-11", name: "كاتب البردي", themeTitle: "مكتبة أون", price: CHARACTER_PRICE_POINTS, accentColor: "#059669" },
  { id: "char-12", name: "قائد النيل", themeTitle: "شط النهر", price: CHARACTER_PRICE_POINTS, accentColor: "#0284C7" },
  { id: "char-13", name: "باني الهرم", themeTitle: "هندسة القدماء", price: CHARACTER_PRICE_POINTS, accentColor: "#B45309" },
  { id: "char-14", name: "صقر الشمس", themeTitle: "أخيتاتون", price: CHARACTER_PRICE_POINTS, accentColor: "#EA580C" },
  { id: "char-15", name: "فارس السلام", themeTitle: "معاهدة قادش", price: CHARACTER_PRICE_POINTS, accentColor: "#16A34A" },
  { id: "char-16", name: "عدّاء البرق", themeTitle: "مسار السرعة", price: CHARACTER_PRICE_POINTS, accentColor: "#2563EB" },
  { id: "char-17", name: "مهرج المرح", themeTitle: "بيت الضحك", price: CHARACTER_PRICE_POINTS, accentColor: "#DB2777" },
  { id: "char-18", name: "بطل القفز", themeTitle: "منصة القفز", price: CHARACTER_PRICE_POINTS, accentColor: "#7C3AED" },
  { id: "char-19", name: "منزلق الأضواء", themeTitle: "نفق الأنوار", price: CHARACTER_PRICE_POINTS, accentColor: "#0D9488" },
  { id: "char-20", name: "أسطورة Mo7dy", themeTitle: "تاج الملاهي", price: CHARACTER_PRICE_POINTS, accentColor: "#DC2626" },
];

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canClaimDailyBonus(state: PlayerShopState): boolean {
  return state.lastDailyBonusDate !== getTodayKey();
}

export function claimDailyBonus(state: PlayerShopState): PlayerShopState {
  if (!canClaimDailyBonus(state)) {
    return state;
  }
  return {
    ...state,
    points: state.points + DAILY_BONUS_POINTS,
    lastDailyBonusDate: getTodayKey(),
  };
}

export function addRunPoints(state: PlayerShopState, earnedPoints: number): PlayerShopState {
  const safePoints = Math.max(0, Math.floor(earnedPoints));
  return {
    ...state,
    points: state.points + safePoints,
  };
}

export function canStartCharacterPurchase(state: PlayerShopState, characterId: string): boolean {
  const character = RUNNER_CHARACTERS.find((c) => c.id === characterId);
  if (!character) return false;
  if (state.ownedCharacterIds.includes(characterId)) return true;
  return state.points >= character.price;
}

export function completeCharacterPurchaseAfterQuiz(
  state: PlayerShopState,
  characterId: string,
  passedThreeHistoryQuestions: boolean
): { ok: boolean; state: PlayerShopState; reason?: string } {
  if (!passedThreeHistoryQuestions) {
    return {
      ok: false,
      state,
      reason: "يجب الإجابة الصحيحة على 3 أسئلة تاريخ لإتمام الشراء.",
    };
  }

  const character = RUNNER_CHARACTERS.find((c) => c.id === characterId);
  if (!character) {
    return { ok: false, state, reason: "الشخصية غير موجودة." };
  }

  if (state.ownedCharacterIds.includes(characterId)) {
    return {
      ok: true,
      state: { ...state, selectedCharacterId: characterId },
    };
  }

  if (state.points < character.price) {
    return {
      ok: false,
      state,
      reason: `نقاطك الحالية غير كافية؛ السعر ${character.price} نقطة.`,
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      points: state.points - character.price,
      ownedCharacterIds: [...state.ownedCharacterIds, characterId],
      selectedCharacterId: characterId,
    },
  };
}

export function selectOwnedCharacter(state: PlayerShopState, characterId: string): PlayerShopState {
  if (!state.ownedCharacterIds.includes(characterId)) {
    return state;
  }
  return {
    ...state,
    selectedCharacterId: characterId,
  };
   }
   
