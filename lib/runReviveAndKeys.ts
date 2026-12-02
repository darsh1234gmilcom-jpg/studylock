export interface PlayerKeysAndRunState {
  keys: number;
  revivesUsedInCurrentRun: number;
  maxRevivesPerRun: number;
}

export const INITIAL_KEYS_COUNT = 2;
export const MAX_REVIVES_PER_RUN = 3;

export function getReviveKeyCost(revivesUsedInCurrentRun: number): number {
  // تكلفة تصاعدية بسيطة تشبه ألعاب الركض: 1 مفتاح ثم 2 ثم 3
  return revivesUsedInCurrentRun + 1;
}

export function collectKeys(state: PlayerKeysAndRunState, amount = 1): PlayerKeysAndRunState {
  const safeAmount = Math.max(0, Math.floor(amount));
  return {
    ...state,
    keys: state.keys + safeAmount,
  };
}

export function startNewRun(state: PlayerKeysAndRunState): PlayerKeysAndRunState {
  return {
    ...state,
    revivesUsedInCurrentRun: 0,
  };
}

export function canAttemptRevive(state: PlayerKeysAndRunState): boolean {
  return state.revivesUsedInCurrentRun < state.maxRevivesPerRun;
}

export function canPayWithKeysToRevive(state: PlayerKeysAndRunState): boolean {
  if (!canAttemptRevive(state)) return false;
  const cost = getReviveKeyCost(state.revivesUsedInCurrentRun);
  return state.keys >= cost;
}

export function reviveByCorrectHistoryAnswer(
  state: PlayerKeysAndRunState,
  answeredCorrectly: boolean
): { revived: boolean; state: PlayerKeysAndRunState; reason?: string } {
  if (!canAttemptRevive(state)) {
    return {
      revived: false,
      state,
      reason: "تم استهلاك الحد الأقصى للرجوع في هذه الجولة.",
    };
  }

  if (!answeredCorrectly) {
    return {
      revived: false,
      state,
      reason: "الإجابة غير صحيحة أو انتهى الوقت؛ يمكنك استخدام المفاتيح للرجوع.",
    };
  }

  return {
    revived: true,
    state: {
      ...state,
      revivesUsedInCurrentRun: state.revivesUsedInCurrentRun + 1,
    },
  };
}

export function reviveBySpendingKeys(
  state: PlayerKeysAndRunState
): { revived: boolean; state: PlayerKeysAndRunState; reason?: string } {
  if (!canAttemptRevive(state)) {
    return {
      revived: false,
      state,
      reason: "تم استهلاك الحد الأقصى للرجوع في هذه الجولة.",
    };
  }

  const cost = getReviveKeyCost(state.revivesUsedInCurrentRun);
  if (state.keys < cost) {
    return {
      revived: false,
      state,
      reason: `تحتاج إلى ${cost} مفتاح للرجوع، ومعك حالياً ${state.keys}.`,
    };
  }

  return {
    revived: true,
    state: {
      ...state,
      keys: state.keys - cost,
      revivesUsedInCurrentRun: state.revivesUsedInCurrentRun + 1,
    },
  };
  }
      
