import type {
  Difficulty,
  HeroAssignment,
  OpponentRoster,
  Position,
  ProPlayer,
  RosterSlot,
} from "../types/domain";
import { getPlayer } from "../data/players";
import { getComfort } from "../data/comfort";
import { getMatchupAdvantage } from "../data/matchups";
import { getDataset } from "../data/registry";
import {
  createSeededRandom,
  deriveSubSeed,
  shuffle,
  type RandomGenerator,
} from "../random/seededRandom";
import { DEFAULT_BUDGET, POSITIONS } from "./roster";

/** Target budget ranges per difficulty (as a fraction of the base budget). */
const DIFFICULTY_BUDGET: Record<Difficulty, { min: number; max: number }> = {
  easy: { min: 0.68, max: 0.76 },
  normal: { min: 0.85, max: 0.92 },
  hard: { min: 1.0, max: 1.0 },
};

/** Maximum number of combinations to evaluate. */
const MAX_SEARCH = 5000;

/**
 * Score a candidate opponent combination for selection.
 *
 * The base score is the average rating (higher = stronger opponent). A small
 * seed-derived jitter is added so that different seeds can produce different
 * (but still strong and budget-valid) opponents instead of always converging
 * on the single highest-rated combination.
 */
function scoreCombination(
  players: ProPlayer[],
  random: RandomGenerator
): number {
  const avgRating =
    players.reduce((sum, p) => sum + p.rating, 0) / players.length;
  // Jitter in the range [-3, 3) is large enough to let the opponent pick
  // slightly weaker (but still budget-valid) combinations sometimes, so the
  // AI is not always the absolute strongest lineup. This keeps matches
  // winnable and makes each generated opponent feel different.
  const jitter = random() * 6 - 3;
  return avgRating + jitter;
}

/**
 * Generate an opponent roster using a seeded random generator.
 *
 * The opponent:
 *  - Has one player per position (1-5)
 *  - Never uses players selected by the user
 *  - Stays within the target budget for the difficulty
 *  - Is deterministic for a given seed
 */
export function generateOpponent(
  seed: string,
  userPlayerIds: string[],
  difficulty: Difficulty,
  budget: number = DEFAULT_BUDGET
): OpponentRoster {
  const random = createSeededRandom(deriveSubSeed(seed, "opponent"));
  const excluded = new Set(userPlayerIds);

  // Group available players by position (primary + secondary).
  const candidatesByPosition = new Map<Position, ProPlayer[]>();
  const { players, heroes } = getDataset();

  for (const position of POSITIONS) {
    const candidates = players.filter(
      (p) =>
        !excluded.has(p.id) &&
        (p.primaryPosition === position || p.secondaryPosition === position)
    );
    candidatesByPosition.set(position, candidates);
  }

  const { min, max } = DIFFICULTY_BUDGET[difficulty];
  const minBudget = budget * min;
  const maxBudget = budget * max;

  let best: ProPlayer[] | null = null;
  let bestScore = -Infinity;
  let searched = 0;

  // Backtracking search over the five positions.
  function search(
    positionIndex: number,
    chosen: ProPlayer[],
    usedIds: Set<string>,
    totalPrice: number
  ): void {
    if (searched >= MAX_SEARCH) {
      return;
    }
    searched += 1;

    if (positionIndex === POSITIONS.length) {
      if (totalPrice >= minBudget && totalPrice <= maxBudget) {
        const score = scoreCombination(chosen, random);
        if (score > bestScore) {
          bestScore = score;
          best = [...chosen];
        }
      }
      return;
    }

    const position = POSITIONS[positionIndex]!;
    const candidates = candidatesByPosition.get(position) ?? [];
    const shuffled = shuffle(random, candidates);

    for (const player of shuffled) {
      if (usedIds.has(player.id)) {
        continue;
      }
      const nextPrice = totalPrice + player.price;
      // Prune: if even adding the cheapest remaining players can't reach min budget, skip.
      if (nextPrice > maxBudget) {
        continue;
      }
      usedIds.add(player.id);
      chosen.push(player);
      search(positionIndex + 1, chosen, usedIds, nextPrice);
      chosen.pop();
      usedIds.delete(player.id);
    }
  }

  search(0, [], new Set(), 0);

  if (!best) {
    // Fallback: pick the cheapest valid player per position.
    best = POSITIONS.map((position) => {
      const candidates = candidatesByPosition.get(position) ?? [];
      return [...candidates].sort((a, b) => a.price - b.price)[0]!;
    });
  }

  const slots: RosterSlot[] = POSITIONS.map((position, index) => ({
    position,
    playerId: best![index]!.id,
  }));

  const heroAssignments = assignOpponentHeroes(seed, slots, difficulty);

  return {
    slots,
    heroAssignments,
    totalPrice: slots.reduce(
      (sum, slot) => sum + (getPlayer(slot.playerId!)?.price ?? 0),
      0
    ),
    difficulty,
  };
}

/**
 * Assign heroes to the opponent roster.
 * Uses a weighted approach: comfort 40%, role fit 20%, meta 15%,
 * composition need 15%, counter 10%.
 */
function assignOpponentHeroes(
  seed: string,
  slots: RosterSlot[],
  difficulty: Difficulty
): HeroAssignment[] {
  const random = createSeededRandom(deriveSubSeed(seed, "opponent-heroes"));
  const assignments: HeroAssignment[] = [];
  const usedHeroes = new Set<string>();

  for (const slot of slots) {
    const player = getPlayer(slot.playerId!);
    if (!player) {
      continue;
    }

    const candidates = getDataset()
      .heroes.filter(
        (h) =>
          h.positions.includes(player.primaryPosition) ||
          (player.secondaryPosition !== undefined &&
            h.positions.includes(player.secondaryPosition))
      )
      .filter((h) => !usedHeroes.has(h.id));

    let bestHero: string | null = null;
    let bestScore = -Infinity;

    for (const hero of candidates) {
      const comfort = getComfort(player.id, hero.id);
      const roleFit = player.primaryPosition === slot.position ? 100 : 85;
      const meta = hero.meta;
      const composition = averageComposition(hero);
      const counter = averageCounter(hero.id, assignments);

      const score =
        comfort * 0.4 +
        roleFit * 0.2 +
        meta * 0.15 +
        composition * 0.15 +
        counter * 0.1 +
        // Seed-derived jitter so the opponent does not always pick the single
        // best hero. This mirrors the user's imperfect hero choices and keeps
        // matches from being unfairly one-sided.
        (random() * 8 - 4);

      if (score > bestScore) {
        bestScore = score;
        bestHero = hero.id;
      }
    }

    if (bestHero) {
      usedHeroes.add(bestHero);
      assignments.push({ playerId: player.id, heroId: bestHero });
    }
  }

  return assignments;
}

function averageComposition(hero: {
  composition: Record<string, number>;
}): number {
  const values = Object.values(hero.composition);
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function averageCounter(heroId: string, assignments: HeroAssignment[]): number {
  if (assignments.length === 0) {
    return 50;
  }
  const total = assignments.reduce(
    (sum, a) => sum + getMatchupAdvantage(heroId, a.heroId),
    0
  );
  return total / assignments.length;
}
