import { describe, expect, it } from "vitest";
import {
  createRunnerState,
  resolveRunnerQuestion,
  tickRunner,
  type RunnerState,
} from "./engine";

describe("Mo7dy runner mechanics", () => {
  it("awards a trophy's 100 points and pauses for a challenge", () => {
    const state: RunnerState = {
      ...createRunnerState(),
      elapsedMs: 4_000,
      nextSpawnMs: 99_000,
      items: [{ id: "cup-1", kind: "cup", lane: 1, y: 0.78 }],
    };

    const result = tickRunner(state, 50, 1, null);

    expect(result.state.score).toBe(100);
    expect(result.state.paused).toBe(true);
    expect(result.events).toContainEqual({ type: "cup", itemId: "cup-1" });
  });

  it("collects a gold ball only in the player's lane and rewards ten points", () => {
    const state: RunnerState = {
      ...createRunnerState(),
      elapsedMs: 1_000,
      nextSpawnMs: 99_000,
      items: [{ id: "coin-1", kind: "coin", lane: 2, y: 0.77 }],
    };

    const result = tickRunner(state, 50, 2, null);

    expect(result.state.coins).toBe(1);
    expect(result.state.score).toBe(10);
    expect(result.events).toContainEqual({ type: "coin" });
  });

  it("lets the player jump over a barrier", () => {
    const state: RunnerState = {
      ...createRunnerState(),
      elapsedMs: 1_000,
      nextSpawnMs: 99_000,
      items: [
        {
          id: "barrier-1",
          kind: "barrier",
          lane: 0,
          y: 0.77,
          safeAction: "jump",
        },
      ],
    };

    const result = tickRunner(state, 50, 0, "jump");

    expect(result.events.some((event) => event.type === "crash")).toBe(false);
    expect(result.state.paused).toBe(false);
  });

  it("uses the shield to absorb one otherwise fatal collision", () => {
    const state: RunnerState = {
      ...createRunnerState(),
      elapsedMs: 1_000,
      shieldUntilMs: 8_000,
      nextSpawnMs: 99_000,
      items: [
        {
          id: "defender-1",
          kind: "defender",
          lane: 1,
          y: 0.77,
          safeAction: "slide",
        },
      ],
    };

    const result = tickRunner(state, 50, 1, null);

    expect(result.state.paused).toBe(false);
    expect(result.state.shieldUntilMs).toBe(0);
    expect(result.events.some((event) => event.type === "crash")).toBe(false);
  });

  it("continues after a correct rescue answer and ends after a wrong one", () => {
    const paused = { ...createRunnerState(), paused: true };
    const saved = resolveRunnerQuestion(paused, "rescue", true);
    const lost = resolveRunnerQuestion(paused, "rescue", false);

    expect(saved.rescued).toBe(true);
    expect(saved.finished).toBe(false);
    expect(saved.paused).toBe(false);
    expect(lost.finished).toBe(true);
  });

  it("ends the round after the player has already used the rescue", () => {
    const state: RunnerState = {
      ...createRunnerState(),
      elapsedMs: 2_000,
      nextSpawnMs: 99_000,
      rescued: true,
      items: [
        {
          id: "defender-after-rescue",
          kind: "defender",
          lane: 1,
          y: 0.77,
          safeAction: "slide",
        },
      ],
    };

    const result = tickRunner(state, 50, 1, null);

    expect(result.state.finished).toBe(true);
    expect(result.events.some((event) => event.type === "crash")).toBe(true);
  });
});
