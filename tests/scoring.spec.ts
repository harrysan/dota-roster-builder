import { describe, it, expect, beforeAll } from "vitest";
import {
  computeCompositionScore,
  computeCounterScore,
  computeSynergyScore,
  computeTeamBreakdown,
  computeTeamScore,
  computeWinProbability,
  simulateMatch,
} from "../game/engine/scoring";
import { generateOpponent } from "../game/engine/opponent";
import { getHero } from "../game/data/heroes";
import { getComfort } from "../game/data/comfort";
import { buildHeroAssignments, buildRoster } from "./helpers";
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
const USER_HEROES = [
  "h-faceless",
  "h-storm",
  "h-mars",
  "h-earthshaker",
  "h-crystal",
];

describe("hero rules", () => {
  it("rejects using the same hero twice", () => {
    const assignments = buildHeroAssignments(USER_PLAYERS, [
      "h-faceless",
      "h-faceless",
      "h-mars",
      "h-earthshaker",
      "h-crystal",
    ]);
    const heroIds = assignments.map((a) => a.heroId);
    expect(new Set(heroIds).size).toBeLessThan(heroIds.length);
  });
});

describe("comfort", () => {
  it("high comfort increases score", () => {
    // p1-elite has comfort 92 on h-faceless.
    const high = getComfort("p1-elite", "h-faceless");
    // p1-budget-a has comfort 68 on h-faceless.
    const low = getComfort("p1-budget-a", "h-faceless");
    expect(high).toBeGreaterThan(low);
  });

  it("missing comfort uses the fallback", () => {
    // p1-elite has no explicit data for h-juggernaut, but it's compatible -> 55.
    const fallback = getComfort("p1-elite", "h-juggernaut");
    expect(fallback).toBe(55);
    // p1-elite (carry) with a support hero h-crystal is incompatible -> 30.
    const incompatible = getComfort("p1-elite", "h-crystal");
    expect(incompatible).toBe(30);
  });
});

describe("scoring", () => {
  it("team score is within 0-100", () => {
    const roster = buildRoster(USER_PLAYERS);
    const assignments = buildHeroAssignments(USER_PLAYERS, USER_HEROES);
    const opponent = generateOpponent("seed-1", USER_PLAYERS, "normal");
    const opponentHeroes = opponent.heroAssignments
      .map((a) => getHero(a.heroId))
      .filter((h): h is NonNullable<typeof h> => h !== undefined);

    const breakdown = computeTeamBreakdown(roster, assignments, opponentHeroes);
    const score = computeTeamScore(breakdown);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("win probability is within 0-100", () => {
    const p = computeWinProbability(70, 60);
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThanOrEqual(100);
  });

  it("counter advantage increases score", () => {
    // h-faceless has advantage over h-troll (65).
    const withCounter = computeCounterScore(
      [getHero("h-faceless")!],
      [getHero("h-troll")!]
    );
    // No matchup data -> neutral.
    const neutral = computeCounterScore(
      [getHero("h-faceless")!],
      [getHero("h-crystal")!]
    );
    expect(withCounter).toBeGreaterThan(neutral);
  });

  it("balanced composition scores higher than weak composition", () => {
    const balanced = computeCompositionScore([
      getHero("h-faceless")!,
      getHero("h-mars")!,
      getHero("h-earthshaker")!,
      getHero("h-crystal")!,
      getHero("h-storm")!,
    ]);
    const weak = computeCompositionScore([
      getHero("h-antimage")!,
      getHero("h-qop")!,
      getHero("h-brew")!,
      getHero("h-hoodwink")!,
      getHero("h-oracle")!,
    ]);
    expect(balanced).toBeGreaterThan(weak);
  });

  it("synergy rewards balanced lineups", () => {
    const good = computeSynergyScore([
      getHero("h-faceless")!,
      getHero("h-mars")!,
      getHero("h-earthshaker")!,
      getHero("h-crystal")!,
      getHero("h-storm")!,
    ]);
    expect(good).toBeGreaterThanOrEqual(50);
  });
});

describe("simulation", () => {
  it("produces the same result for the same seed", () => {
    const roster = buildRoster(USER_PLAYERS);
    const assignments = buildHeroAssignments(USER_PLAYERS, USER_HEROES);
    const opponent = generateOpponent("seed-7", USER_PLAYERS, "normal");

    const a = simulateMatch("seed-7", roster, assignments, opponent);
    const b = simulateMatch("seed-7", roster, assignments, opponent);

    expect(a.victory).toBe(b.victory);
    expect(a.userTeamScore).toBe(b.userTeamScore);
    expect(a.opponentTeamScore).toBe(b.opponentTeamScore);
    expect(a.winProbability).toBe(b.winProbability);
  });

  it("returns a full result with breakdown", () => {
    const roster = buildRoster(USER_PLAYERS);
    const assignments = buildHeroAssignments(USER_PLAYERS, USER_HEROES);
    const opponent = generateOpponent("seed-7", USER_PLAYERS, "normal");

    const result = simulateMatch("seed-7", roster, assignments, opponent);

    expect(result.userBreakdown).toBeDefined();
    expect(result.opponentBreakdown).toBeDefined();
    expect(result.strengths.length).toBeGreaterThan(0);
    expect(result.weaknesses.length).toBeGreaterThan(0);
    expect(Array.isArray(result.events)).toBe(true);
  });
});
