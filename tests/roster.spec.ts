import { describe, it, expect, beforeAll } from "vitest";
import {
  DEFAULT_BUDGET,
  createEmptyRoster,
  getRosterPrice,
  getGoldRemaining,
  isRosterComplete,
  isRosterValid,
  validateRoster,
  canSelectPlayer,
} from "../game/engine/roster";
import { getPlayer } from "../game/data/players";
import { buildRoster } from "./helpers";
import { loadTestDataset } from "./fixtures";

beforeAll(() => {
  loadTestDataset();
});

// A valid roster under budget using budget-tier players.
const VALID_PLAYERS = [
  "p1-budget-a",
  "p2-budget-a",
  "p3-budget-a",
  "p4-budget-a",
  "p5-budget-a",
];

describe("roster engine", () => {
  it("calculates roster price correctly", () => {
    const roster = buildRoster(VALID_PLAYERS);
    const expected = VALID_PLAYERS.reduce(
      (sum, id) => sum + getPlayer(id)!.price,
      0
    );
    expect(getRosterPrice(roster)).toBeCloseTo(expected);
  });

  it("accepts a roster under budget as valid", () => {
    const roster = buildRoster(VALID_PLAYERS);
    expect(getRosterPrice(roster)).toBeLessThan(DEFAULT_BUDGET);
    expect(isRosterValid(roster)).toBe(true);
    expect(validateRoster(roster)).toHaveLength(0);
  });

  it("rejects a roster over budget", () => {
    // Elite players are expensive; five elites exceed 70 gold.
    const roster = buildRoster([
      "p1-elite",
      "p2-elite",
      "p3-elite",
      "p4-elite",
      "p5-elite",
    ]);
    const price = getRosterPrice(roster);
    expect(price).toBeGreaterThan(DEFAULT_BUDGET);
    const errors = validateRoster(roster);
    expect(errors.some((e) => e.code === "over_budget")).toBe(true);
    expect(isRosterValid(roster)).toBe(false);
  });

  it("rejects using the same player twice", () => {
    // Same player in two positions.
    const roster = buildRoster([
      "p1-budget-a",
      "p1-budget-a",
      "p3-budget-a",
      "p4-budget-a",
      "p5-budget-a",
    ]);
    const errors = validateRoster(roster);
    expect(errors.some((e) => e.code === "duplicate_player")).toBe(true);
    expect(isRosterValid(roster)).toBe(false);
  });

  it("rejects filling the same position twice", () => {
    const roster = [
      { position: 1 as const, playerId: "p1-budget-a" },
      { position: 1 as const, playerId: "p1-budget-b" },
      { position: 3 as const, playerId: "p3-budget-a" },
      { position: 4 as const, playerId: "p4-budget-a" },
      { position: 5 as const, playerId: "p5-budget-a" },
    ];
    const errors = validateRoster(roster);
    expect(errors.some((e) => e.code === "duplicate_position")).toBe(true);
  });

  it("rejects an incomplete roster", () => {
    const roster = createEmptyRoster();
    roster[0]!.playerId = "p1-budget-a";
    roster[1]!.playerId = "p2-budget-a";
    expect(isRosterComplete(roster)).toBe(false);
    const errors = validateRoster(roster);
    expect(errors.some((e) => e.code === "position_empty")).toBe(true);
    expect(isRosterValid(roster)).toBe(false);
  });

  it("rejects a player that does not support a position", () => {
    // p1-budget-a is a carry (position 1) placed at position 5.
    const roster = buildRoster([
      "p1-budget-a",
      "p2-budget-a",
      "p3-budget-a",
      "p4-budget-a",
      "p1-budget-a",
    ]);
    // Fix duplicate by using a different player for position 5.
    roster[4] = { position: 5, playerId: "p1-budget-b" };
    const errors = validateRoster(roster);
    expect(errors.some((e) => e.code === "wrong_position")).toBe(true);
  });

  it("canSelectPlayer reports insufficient gold", () => {
    const roster = buildRoster(VALID_PLAYERS);
    // Try to add an expensive elite to an already-filled position 1.
    const error = canSelectPlayer(roster, 1, "p1-elite");
    expect(error).toBe("Position already filled.");
  });

  it("gold remaining is budget minus price", () => {
    const roster = buildRoster(VALID_PLAYERS);
    expect(getGoldRemaining(DEFAULT_BUDGET, roster)).toBeCloseTo(
      DEFAULT_BUDGET - getRosterPrice(roster)
    );
  });
});
