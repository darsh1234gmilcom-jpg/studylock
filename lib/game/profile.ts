import AsyncStorage from "@react-native-async-storage/async-storage";

export type GameRecord = {
  id: string;
  name: string;
  score: number;
  coins: number;
  distance: number;
  playedAt: string;
};

export type PlayerProfile = {
  playerName: string;
  leaderboard: GameRecord[];
};

export const PROFILE_STORAGE_KEY = "mo7dy.runner.profile.v1";
export const DEFAULT_PROFILE: PlayerProfile = {
  playerName: "",
  leaderboard: [],
};
const LEADERBOARD_LIMIT = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeRecord(value: unknown): GameRecord | null {
  if (!isRecord(value)) return null;
  const { id, name, score, coins, distance, playedAt } = value;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof score !== "number" ||
    !Number.isFinite(score) ||
    score < 0 ||
    typeof coins !== "number" ||
    !Number.isFinite(coins) ||
    coins < 0 ||
    typeof distance !== "number" ||
    !Number.isFinite(distance) ||
    distance < 0 ||
    typeof playedAt !== "string"
  )
    return null;
  return {
    id,
    name: name.slice(0, 24),
    score: Math.floor(score),
    coins: Math.floor(coins),
    distance: Math.floor(distance),
    playedAt,
  };
}

export function parsePlayerProfile(raw: string | null): PlayerProfile {
  if (!raw) return { ...DEFAULT_PROFILE, leaderboard: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_PROFILE, leaderboard: [] };
    const playerName =
      typeof parsed.playerName === "string"
        ? parsed.playerName.slice(0, 24)
        : "";
    const leaderboard = Array.isArray(parsed.leaderboard)
      ? parsed.leaderboard
          .map(sanitizeRecord)
          .filter((entry): entry is GameRecord => entry !== null)
      : [];
    leaderboard.sort(
      (a, b) => b.score - a.score || b.playedAt.localeCompare(a.playedAt),
    );
    return { playerName, leaderboard: leaderboard.slice(0, LEADERBOARD_LIMIT) };
  } catch {
    return { ...DEFAULT_PROFILE, leaderboard: [] };
  }
}

export async function loadPlayerProfile(): Promise<PlayerProfile> {
  try {
    return parsePlayerProfile(await AsyncStorage.getItem(PROFILE_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_PROFILE, leaderboard: [] };
  }
}

export async function savePlayerProfile(profile: PlayerProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

export function addGameRecord(
  profile: PlayerProfile,
  record: GameRecord,
): PlayerProfile {
  const leaderboard = [
    record,
    ...profile.leaderboard.filter((entry) => entry.id !== record.id),
  ]
    .sort((a, b) => b.score - a.score || b.playedAt.localeCompare(a.playedAt))
    .slice(0, LEADERBOARD_LIMIT);
  return { ...profile, leaderboard };
}
