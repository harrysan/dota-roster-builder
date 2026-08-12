import { describe, it, expect, beforeAll } from "vitest";
import { generateOpponent } from "../game/engine/opponent";
import { DEFAULT_BUDGET, POSITIONS } from "../game/engine/roster";
import { getPlayer } from "../game/data/players";
import { buildRoster } from "./helpers";
import { loadTestDataset } from "./fixtures";

beforeAll(() => {
  loadTestDataset();
});

const USER_PLAYERS = [
  "p1-budget-a",
  "p2-budget-a",
  "p3-budget-a",
  "p4-budget-a",
  "p5-budget-a",
];

describe("opponent generator", () => {
  it("generates an opponent with all five positions filled", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const filledPositions = opponent.slots.filter((s) => s.playerId !== null);
    expect(filledPositions).toHaveLength(5);
    for (const position of POSITIONS) {
      expect(opponent.slots.some((s) => s.position === position)).toBe(true);
    }
  });

  it("does not use any user-selected players", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const opponentIds = opponent.slots.map((s) => s.playerId);
    for (const id of opponentIds) {
      expect(USER_PLAYERS).not.toContain(id);
    }
  });

  it("keeps opponent budget within the target range", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    // Normal target is 85-92% of budget (tuned for balance).
    expect(opponent.totalPrice).toBeLessThanOrEqual(DEFAULT_BUDGET * 0.92);
    expect(opponent.totalPrice).toBeGreaterThanOrEqual(DEFAULT_BUDGET * 0.85);
  });

  it("produces the same opponent for the same seed", () => {
    const a = generateOpponent("seed-42", USER_PLAYERS, "hard");
    const b = generateOpponent("seed-42", USER_PLAYERS, "hard");
    expect(a.slots.map((s) => s.playerId)).toEqual(
      b.slots.map((s) => s.playerId)
    );
    expect(a.heroAssignments).toEqual(b.heroAssignments);
  });

  it("produces different opponents for different seeds", () => {
    const a = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const b = generateOpponent("seed-2", USER_PLAYERS, "normal");
    const aIds = a.slots.map((s) => s.playerId).join(",");
    const bIds = b.slots.map((s) => s.playerId).join(",");
    expect(aIds).not.toEqual(bIds);
  });

  it("assigns a hero to every opponent player", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const playerIds = opponent.slots.map((s) => s.playerId);
    const assignedIds = opponent.heroAssignments.map((a) => a.playerId);
    for (const id of playerIds) {
      expect(assignedIds).toContain(id);
    }
  });

  it("does not reuse the same hero twice in the opponent", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const heroIds = opponent.heroAssignments.map((a) => a.heroId);
    expect(new Set(heroIds).size).toBe(heroIds.length);
  });

  it("opponent players are valid and exist", () => {
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    for (const slot of opponent.slots) {
      expect(getPlayer(slot.playerId!)).toBeDefined();
    }
  });
});
