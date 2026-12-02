export type Lane = 0 | 1 | 2;
export type RunnerAction = "jump" | "slide" | null;
export type ItemKind =
  | "coin"
  | "cup"
  | "barrier"
  | "defender"
  | "shield"
  | "magnet";
export type QuestionMode = "challenge" | "rescue";

export type RunnerItem = {
  id: string;
  kind: ItemKind;
  lane: Lane;
  y: number;
  safeAction?: Exclude<RunnerAction, null>;
};

export type RunnerState = {
  score: number;
  coins: number;
  distance: number;
  elapsedMs: number;
  nextSpawnMs: number;
  spawnIndex: number;
  items: RunnerItem[];
  shieldUntilMs: number;
  magnetUntilMs: number;
  rescued: boolean;
  paused: boolean;
  finished: boolean;
};

export type RunnerEvent =
  | { type: "cup"; itemId: string }
  | { type: "crash"; itemId: string }
  | { type: "powerup"; kind: "shield" | "magnet" }
  | { type: "coin" };

export const PLAYER_CONTACT_Y = 0.79;
const CONTACT_WINDOW = 0.055;
const POWER_DURATION_MS = 8_000;
const SPAWN_INTERVAL_MS = 1_050;
const ITEM_PATTERN: ItemKind[] = [
  "coin",
  "coin",
  "barrier",
  "coin",
  "defender",
  "coin",
  "cup",
  "coin",
  "shield",
  "coin",
  "magnet",
];

export function createRunnerState(): RunnerState {
  return {
    score: 0,
    coins: 0,
    distance: 0,
    elapsedMs: 0,
    nextSpawnMs: 700,
    spawnIndex: 0,
    items: [],
    shieldUntilMs: 0,
    magnetUntilMs: 0,
    rescued: false,
    paused: false,
    finished: false,
  };
}

function laneForSpawn(index: number): Lane {
  return ((index * 2 + 1) % 3) as Lane;
}

function makeSpawn(index: number): RunnerItem {
  const kind = ITEM_PATTERN[index % ITEM_PATTERN.length]!;
  return {
    id: `run-${index}`,
    kind,
    lane: laneForSpawn(index),
    y: 0,
    ...(kind === "barrier" ? { safeAction: "jump" as const } : {}),
    ...(kind === "defender" ? { safeAction: "slide" as const } : {}),
  };
}

export function tickRunner(
  state: RunnerState,
  deltaMs: number,
  playerLane: Lane,
  action: RunnerAction,
): { state: RunnerState; events: RunnerEvent[] } {
  if (state.paused || state.finished || deltaMs <= 0)
    return { state, events: [] };

  const elapsedMs = state.elapsedMs + deltaMs;
  const speed = 0.105 + Math.min(elapsedMs / 300_000, 0.055);
  const movedItems = state.items.map((item) => ({
    ...item,
    y: item.y + (deltaMs / 1_000) * speed,
  }));
  let score =
    state.score +
    Math.floor(elapsedMs / 1_000) -
    Math.floor(state.elapsedMs / 1_000);
  let coins = state.coins;
  let shieldUntilMs = state.shieldUntilMs;
  let magnetUntilMs = state.magnetUntilMs;
  const events: RunnerEvent[] = [];
  const kept: RunnerItem[] = [];
  let paused = false;
  let finished: boolean = state.finished;

  for (const item of movedItems) {
    const crossedPlayer =
      item.y >= PLAYER_CONTACT_Y - CONTACT_WINDOW &&
      item.y <= PLAYER_CONTACT_Y + CONTACT_WINDOW;
    const magnetCollect =
      item.kind === "coin" &&
      elapsedMs < magnetUntilMs &&
      item.y >= 0.55 &&
      Math.abs(item.lane - playerLane) <= 1;
    const touchingLane = item.lane === playerLane;

    if (
      item.kind === "coin" &&
      (magnetCollect || (touchingLane && crossedPlayer))
    ) {
      score += 10;
      coins += 1;
      events.push({ type: "coin" });
      continue;
    }

    if (!touchingLane || !crossedPlayer) {
      if (item.y <= 1.04) kept.push(item);
      continue;
    }

    if (item.kind === "cup") {
      score += 100;
      paused = true;
      events.push({ type: "cup", itemId: item.id });
      continue;
    }

    if (item.kind === "shield" || item.kind === "magnet") {
      if (item.kind === "shield") shieldUntilMs = elapsedMs + POWER_DURATION_MS;
      else magnetUntilMs = elapsedMs + POWER_DURATION_MS;
      events.push({ type: "powerup", kind: item.kind });
      continue;
    }

    if (item.kind === "barrier" || item.kind === "defender") {
      if (item.safeAction && action === item.safeAction) continue;
      if (elapsedMs < shieldUntilMs) {
        shieldUntilMs = 0;
        events.push({ type: "powerup", kind: "shield" });
        continue;
      }
      paused = true;
      finished = state.rescued;
      events.push({ type: "crash", itemId: item.id });
      continue;
    }

    if (item.y <= 1.04) kept.push(item);
  }

  let spawnIndex = state.spawnIndex;
  let nextSpawnMs = state.nextSpawnMs;
  if (!paused && elapsedMs >= nextSpawnMs) {
    kept.push(makeSpawn(spawnIndex));
    spawnIndex += 1;
    nextSpawnMs = elapsedMs + SPAWN_INTERVAL_MS;
  }

  return {
    state: {
      ...state,
      score,
      coins,
      distance: state.distance + Math.round(deltaMs * speed * 8),
      elapsedMs,
      nextSpawnMs,
      spawnIndex,
      items: kept,
      shieldUntilMs,
      magnetUntilMs,
      paused,
      finished,
    },
    events,
  };
}

export function resolveRunnerQuestion(
  state: RunnerState,
  mode: QuestionMode,
  correct: boolean,
): RunnerState {
  if (mode === "rescue") {
    if (!correct) return { ...state, paused: true, finished: true };
    return {
      ...state,
      paused: false,
      rescued: true,
      shieldUntilMs: state.elapsedMs + 2_500,
    };
  }

  return {
    ...state,
    paused: false,
    score: correct ? state.score + 25 : state.score,
  };
}
