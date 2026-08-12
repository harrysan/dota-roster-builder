import { describe, it, expect, beforeAll } from "vitest";
import { getPlayer } from "../game/data/players";
import { heroesByPosition } from "../game/data/heroes";
import { getComfort } from "../game/data/comfort";
import { getDataset } from "../game/data/registry";
import { generateOpponent } from "../game/engine/opponent";
import { simulateMatch } from "../game/engine/scoring";
import { createEmptyRoster, POSITIONS } from "../game/engine/roster";
import { createSeededRandom, deriveSubSeed } from "../game/random/seededRandom";
import type {
  Position,
  RosterSlot,
  HeroAssignment,
} from "../game/types/domain";
import { loadTestDataset } from "./fixtures";

beforeAll(() => {
  loadTestDataset();
});

const BUDGET = 70;
const ITERATIONS = 150;

/** Build a random valid roster within budget. */
function randomRoster(random: () => number): RosterSlot[] {
  const roster = createEmptyRoster();
  const used = new Set<string>();
  for (const position of POSITIONS) {
    const spent = roster.reduce(
      (sum, s) => sum + (s.playerId ? getPlayer(s.playerId)?.price ?? 0 : 0),
      0
    );
    const candidates = getDataset().players.filter(
      (p) =>
        !used.has(p.id) &&
        (p.primaryPosition === position || p.secondaryPosition === position) &&
        spent + p.price <= BUDGET
    );
    if (candidates.length === 0) {
      return randomRoster(random);
    }
    const pick = candidates[Math.floor(random() * candidates.length)]!;
    used.add(pick.id);
    roster.find((s) => s.position === position)!.playerId = pick.id;
  }
  return roster;
}

/** Assign a hero to each player, preferring high comfort. */
function assignHeroes(
  roster: RosterSlot[],
  random: () => number
): HeroAssignment[] {
  const assignments: HeroAssignment[] = [];
  const usedHeroes = new Set<string>();
  for (const slot of roster) {
    const player = getPlayer(slot.playerId!);
    if (!player) continue;
    const candidates = heroesByPosition(slot.position).filter(
      (h) => !usedHeroes.has(h.id)
    );
    if (candidates.length === 0) continue;
    const sorted = [...candidates].sort(
      (a, b) => getComfort(player.id, b.id) - getComfort(player.id, a.id)
    );
    const pick =
      random() < 0.7
        ? sorted[0]!
        : sorted[Math.floor(random() * sorted.length)]!;
    usedHeroes.add(pick.id);
    assignments.push({ playerId: player.id, heroId: pick.id });
  }
  return assignments;
}

/** Run the audit for a difficulty and return win probabilities. */
function audit(difficulty: "easy" | "normal" | "hard"): number[] {
  const random = createSeededRandom(deriveSubSeed("playtest", difficulty));
  const probabilities: number[] = [];
  for (let i = 0; i < ITERATIONS; i++) {
    const roster = randomRoster(random);
    const userPlayerIds = roster
      .filter((s) => s.playerId)
      .map((s) => s.playerId as string);
    const assignments = assignHeroes(roster, random);
    const opponent = generateOpponent(
      `seed-${i}`,
      userPlayerIds,
      difficulty,
      BUDGET
    );
    const result = simulateMatch(`seed-${i}`, roster, assignments, opponent);
    probabilities.push(result.winProbability);
  }
  return probabilities;
}

function average(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

describe("balance audit", () => {
  it("easy difficulty gives the player a clear advantage", () => {
    const probs = audit("easy");
    expect(average(probs)).toBeGreaterThan(55);
  });

  it("normal difficulty is roughly even", () => {
    const probs = audit("normal");
    expect(average(probs)).toBeGreaterThan(45);
    expect(average(probs)).toBeLessThan(60);
  });

  it("hard difficulty is challenging", () => {
    const probs = audit("hard");
    expect(average(probs)).toBeLessThan(55);
  });

  it("win probability is never extreme (no guaranteed wins/losses)", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const probs = audit(difficulty);
      for (const p of probs) {
        expect(p).toBeGreaterThan(20);
        expect(p).toBeLessThan(80);
      }
    }
  });
});
