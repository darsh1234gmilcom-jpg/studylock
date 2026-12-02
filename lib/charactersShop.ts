import { CHARACTER_PRICE_POINTS, DAILY_BONUS_POINTS } from "./historyQuizGate";

export type CostumeStyle = "racer" | "stripe" | "varsity" | "star" | "zip";

export interface RunnerCharacter {
  id: string;
  name: string;
  themeTitle: string;
  price: number;
  accentColor: string;
  outfitColor: string;
  trimColor: string;
  shortsColor: string;
  capColor: string;
  shoeColor: string;
  lensColor: string;
  costumeStyle: CostumeStyle;
  isDefaultUnlocked?: boolean;
}

export interface PlayerShopState {
  points: number;
  ownedCharacterIds: string[];
  selectedCharacterId: string;
  lastDailyBonusDate: string | null; // YYYY-MM-DD
}

export const RUNNER_CHARACTERS: RunnerCharacter[] = [
  { id: "char-01", name: "مؤدب الملاهي", themeTitle: "جاكيت المهرجان", price: 0, accentColor: "#17B9BC", outfitColor: "#F35C66", trimColor: "#18BFC1", shortsColor: "#0D9EA8", capColor: "#11B7C2", shoeColor: "#F07A34", lensColor: "#F79A40", costumeStyle: "racer", isDefaultUnlocked: true },
  { id: "char-02", name: "فارس الأفعوانية", themeTitle: "سريع البرق", price: CHARACTER_PRICE_POINTS, accentColor: "#E63946", outfitColor: "#E63946", trimColor: "#FFD166", shortsColor: "#3155A4", capColor: "#183153", shoeColor: "#F4F6FF", lensColor: "#63D2F2", costumeStyle: "stripe" },
  { id: "char-03", name: "بطل الدوامة", themeTitle: "كاروسيل ذهبي", price: CHARACTER_PRICE_POINTS, accentColor: "#F4A261", outfitColor: "#F08A45", trimColor: "#FFE08A", shortsColor: "#55338D", capColor: "#F4A261", shoeColor: "#FDE7BD", lensColor: "#7546B9", costumeStyle: "star" },
  { id: "char-04", name: "ساحر التذاكر", themeTitle: "ألوان العجلة", price: CHARACTER_PRICE_POINTS, accentColor: "#2A9D8F", outfitColor: "#247D76", trimColor: "#F0D36B", shortsColor: "#204863", capColor: "#F0D36B", shoeColor: "#D9FFF2", lensColor: "#39BBA8", costumeStyle: "zip" },
  { id: "char-05", name: "عدّاء الفشار", themeTitle: "فشار الكراميل", price: CHARACTER_PRICE_POINTS, accentColor: "#FFB703", outfitColor: "#F2A900", trimColor: "#FFF0B5", shortsColor: "#BD4F34", capColor: "#FFF1C6", shoeColor: "#E75D41", lensColor: "#E77B35", costumeStyle: "varsity" },
  { id: "char-06", name: "نجم البالونات", themeTitle: "سماء قوس قزح", price: CHARACTER_PRICE_POINTS, accentColor: "#FB8500", outfitColor: "#F06E74", trimColor: "#8CE4D8", shortsColor: "#2867A6", capColor: "#59C7C2", shoeColor: "#FFF4D7", lensColor: "#F29B46", costumeStyle: "star" },
  { id: "char-07", name: "متسابق السيارات", themeTitle: "حلبة التصادم", price: CHARACTER_PRICE_POINTS, accentColor: "#3A86FF", outfitColor: "#2563EB", trimColor: "#FFDA52", shortsColor: "#183D77", capColor: "#EF4444", shoeColor: "#F8FAFC", lensColor: "#65C8FF", costumeStyle: "racer" },
  { id: "char-08", name: "أمير السيرك", themeTitle: "خيمة العروض", price: CHARACTER_PRICE_POINTS, accentColor: "#8338EC", outfitColor: "#7936C7", trimColor: "#F7C948", shortsColor: "#E64B78", capColor: "#F04F70", shoeColor: "#FFD76B", lensColor: "#A8E9FF", costumeStyle: "stripe" },
  { id: "char-09", name: "حارس البوابة", themeTitle: "مدخل الملاهي", price: CHARACTER_PRICE_POINTS, accentColor: "#FF006E", outfitColor: "#D83378", trimColor: "#F3C6DD", shortsColor: "#323E76", capColor: "#25345D", shoeColor: "#F8F4FA", lensColor: "#FF9BC6", costumeStyle: "varsity" },
  { id: "char-10", name: "رحالة التاريخ", themeTitle: "زمن الفراعنة", price: CHARACTER_PRICE_POINTS, accentColor: "#D97706", outfitColor: "#A95D28", trimColor: "#E9CB72", shortsColor: "#356351", capColor: "#B9853B", shoeColor: "#EBD5A7", lensColor: "#82C9A0", costumeStyle: "zip" },
  { id: "char-11", name: "كاتب البردي", themeTitle: "مكتبة أون", price: CHARACTER_PRICE_POINTS, accentColor: "#059669", outfitColor: "#13866C", trimColor: "#CBEA91", shortsColor: "#31597E", capColor: "#E7C35F", shoeColor: "#E9F4E7", lensColor: "#78D9B3", costumeStyle: "star" },
  { id: "char-12", name: "قائد النيل", themeTitle: "شط النهر", price: CHARACTER_PRICE_POINTS, accentColor: "#0284C7", outfitColor: "#1686BB", trimColor: "#F2DE8F", shortsColor: "#24466C", capColor: "#13A7B0", shoeColor: "#EAF7FF", lensColor: "#7DE2F7", costumeStyle: "stripe" },
  { id: "char-13", name: "باني الهرم", themeTitle: "رمال الذهب", price: CHARACTER_PRICE_POINTS, accentColor: "#B45309", outfitColor: "#B86B29", trimColor: "#FFE28C", shortsColor: "#40505C", capColor: "#F0D16B", shoeColor: "#F4DFC0", lensColor: "#D9A248", costumeStyle: "varsity" },
  { id: "char-14", name: "صقر الشمس", themeTitle: "أجنحة النور", price: CHARACTER_PRICE_POINTS, accentColor: "#EA580C", outfitColor: "#E65B2E", trimColor: "#FFDC75", shortsColor: "#49468B", capColor: "#E6B949", shoeColor: "#FFF1D5", lensColor: "#F5A24B", costumeStyle: "racer" },
  { id: "char-15", name: "فارس السلام", themeTitle: "أخضر الوادي", price: CHARACTER_PRICE_POINTS, accentColor: "#16A34A", outfitColor: "#198653", trimColor: "#F3DF83", shortsColor: "#315E46", capColor: "#257B4B", shoeColor: "#F1F6DB", lensColor: "#9BE779", costumeStyle: "zip" },
  { id: "char-16", name: "عدّاء البرق", themeTitle: "مسار السرعة", price: CHARACTER_PRICE_POINTS, accentColor: "#2563EB", outfitColor: "#2C52CC", trimColor: "#8DEBFF", shortsColor: "#1D356D", capColor: "#172B5E", shoeColor: "#F7FDFF", lensColor: "#68BFFF", costumeStyle: "stripe" },
  { id: "char-17", name: "مهرج المرح", themeTitle: "بيت الضحك", price: CHARACTER_PRICE_POINTS, accentColor: "#DB2777", outfitColor: "#DF4381", trimColor: "#F6D46D", shortsColor: "#6541A8", capColor: "#FFCA52", shoeColor: "#FF6B56", lensColor: "#6AE2D0", costumeStyle: "star" },
  { id: "char-18", name: "بطل القفز", themeTitle: "منصة القفز", price: CHARACTER_PRICE_POINTS, accentColor: "#7C3AED", outfitColor: "#7043C7", trimColor: "#90E3FF", shortsColor: "#24506C", capColor: "#5435A1", shoeColor: "#F3E9FF", lensColor: "#8FCBFF", costumeStyle: "varsity" },
  { id: "char-19", name: "منزلق الأضواء", themeTitle: "نفق الأنوار", price: CHARACTER_PRICE_POINTS, accentColor: "#0D9488", outfitColor: "#0F8D80", trimColor: "#FFE27D", shortsColor: "#285371", capColor: "#FF6B76", shoeColor: "#E7FFF7", lensColor: "#6BE2E0", costumeStyle: "zip" },
  { id: "char-20", name: "أسطورة Mo7dy", themeTitle: "تاج الملاهي", price: CHARACTER_PRICE_POINTS, accentColor: "#DC2626", outfitColor: "#C7354A", trimColor: "#FFD54F", shortsColor: "#26385C", capColor: "#17233F", shoeColor: "#F5F7FC", lensColor: "#FF9C63", costumeStyle: "racer" },
];

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canClaimDailyBonus(state: PlayerShopState): boolean {
  return state.lastDailyBonusDate !== getTodayKey();
}

export function claimDailyBonus(state: PlayerShopState): PlayerShopState {
  if (!canClaimDailyBonus(state)) return state;
  return {
    ...state,
    points: state.points + DAILY_BONUS_POINTS,
    lastDailyBonusDate: getTodayKey(),
  };
}

export function addRunPoints(state: PlayerShopState, earnedPoints: number): PlayerShopState {
  const safePoints = Math.max(0, Math.floor(earnedPoints));
  return { ...state, points: state.points + safePoints };
}

export function canStartCharacterPurchase(state: PlayerShopState, characterId: string): boolean {
  const character = RUNNER_CHARACTERS.find((candidate) => candidate.id === characterId);
  if (!character) return false;
  if (state.ownedCharacterIds.includes(characterId)) return true;
  return state.points >= character.price;
}

export function completeCharacterPurchaseAfterQuiz(
  state: PlayerShopState,
  characterId: string,
  passedThreeHistoryQuestions: boolean,
): { ok: boolean; state: PlayerShopState; reason?: string } {
  if (!passedThreeHistoryQuestions) {
    return {
      ok: false,
      state,
      reason: "يجب الإجابة الصحيحة على 3 أسئلة تاريخ لإتمام الشراء.",
    };
  }

  const character = RUNNER_CHARACTERS.find((candidate) => candidate.id === characterId);
  if (!character) return { ok: false, state, reason: "الشخصية غير موجودة." };

  if (state.ownedCharacterIds.includes(characterId)) {
    return { ok: true, state: { ...state, selectedCharacterId: characterId } };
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
  if (!state.ownedCharacterIds.includes(characterId)) return state;
  return { ...state, selectedCharacterId: characterId };
}
