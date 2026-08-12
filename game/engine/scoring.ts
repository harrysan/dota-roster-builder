import type {
  Hero,
  HeroAssignment,
  MatchEvent,
  MatchResult,
  OpponentRoster,
  ProPlayer,
  RosterSlot,
  ScoreBreakdown,
} from "../types/domain";
import { getPlayer } from "../data/players";
import { getHero } from "../data/heroes";
import { getComfort } from "../data/comfort";
import { getMatchupAdvantage } from "../data/matchups";
import {
  createSeededRandom,
  deriveSubSeed,
  randomInt,
} from "../random/seededRandom";
import { getRoleFit } from "./roster";

/** Composition attribute weights. */
const COMPOSITION_WEIGHTS: Record<keyof Hero["composition"], number> = {
  teamfight: 0.2,
  initiation: 0.15,
  disable: 0.15,
  scaling: 0.15,
  objective: 0.15,
  waveClear: 0.1,
  save: 0.1,
};

/** Penalty thresholds for weak composition attributes. */
const PENALTY_THRESHOLDS = {
  initiation: 35,
  disable: 35,
  objective: 30,
};

/** Team score weights. */
const TEAM_WEIGHTS = {
  playerRating: 0.35,
  comfort: 0.25,
  roleFit: 0.1,
  composition: 0.15,
  counter: 0.1,
  synergy: 0.05,
};

/** Clamp a value to [0, 100]. */
function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/** Average of an array of numbers. */
function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Compute the composition score for a set of heroes.
 * Weighted average of composition attributes with penalties for weak
 * initiation, disable, and objective.
 */
export function computeCompositionScore(heroes: Hero[]): number {
  if (heroes.length === 0) {
    return 0;
  }

  const total = heroes.reduce((sum, hero) => {
    let score = 0;
    for (const [key, weight] of Object.entries(COMPOSITION_WEIGHTS)) {
      score += hero.composition[key as keyof Hero["composition"]] * weight;
    }
    return sum + score;
  }, 0);

  const base = total / heroes.length;

  // Apply penalties for weak attributes.
  const avgInitiation = average(heroes.map((h) => h.composition.initiation));
  const avgDisable = average(heroes.map((h) => h.composition.disable));
  const avgObjective = average(heroes.map((h) => h.composition.objective));

  let penalty = 0;
  if (avgInitiation < PENALTY_THRESHOLDS.initiation) {
    penalty += (PENALTY_THRESHOLDS.initiation - avgInitiation) * 0.5;
  }
  if (avgDisable < PENALTY_THRESHOLDS.disable) {
    penalty += (PENALTY_THRESHOLDS.disable - avgDisable) * 0.5;
  }
  if (avgObjective < PENALTY_THRESHOLDS.objective) {
    penalty += (PENALTY_THRESHOLDS.objective - avgObjective) * 0.5;
  }

  return clamp(base - penalty);
}

/**
 * Compute the counter score for a team's heroes against the opponent's heroes.
 * Each user hero is compared against all opponent heroes; matchup advantage
 * is used when available, otherwise 0. Normalized to 0-100.
 */
export function computeCounterScore(
  userHeroes: Hero[],
  opponentHeroes: Hero[]
): number {
  if (userHeroes.length === 0 || opponentHeroes.length === 0) {
    return 50;
  }

  let total = 0;
  let count = 0;

  for (const userHero of userHeroes) {
    for (const oppHero of opponentHeroes) {
      const advantage = getMatchupAdvantage(userHero.id, oppHero.id);
      total += advantage;
      count += 1;
    }
  }

  const raw = count > 0 ? total / count : 50;
  // Normalize: matchup values range roughly 50-68, map to 0-100.
  const normalized = ((raw - 50) / 20) * 100 + 50;
  return clamp(normalized);
}

/** Compute the synergy score based on composition balance. */
export function computeSynergyScore(heroes: Hero[]): number {
  if (heroes.length === 0) {
    return 50;
  }

  // Balanced composition (good mix of teamfight, initiation, disable, save)
  // scores higher. We reward having at least one strong initiator, one
  // strong disabler, and one strong save.
  const hasInitiation = heroes.some((h) => h.composition.initiation >= 70);
  const hasDisable = heroes.some((h) => h.composition.disable >= 70);
  const hasSave = heroes.some((h) => h.composition.save >= 70);
  const hasTeamfight = heroes.some((h) => h.composition.teamfight >= 70);

  let score = 50;
  if (hasInitiation) score += 12;
  if (hasDisable) score += 12;
  if (hasSave) score += 8;
  if (hasTeamfight) score += 8;

  return clamp(score);
}

/**
 * Compute the full score breakdown for a team.
 */
export function computeTeamBreakdown(
  roster: RosterSlot[],
  heroAssignments: HeroAssignment[],
  opponentHeroes: Hero[]
): ScoreBreakdown {
  const players: ProPlayer[] = [];
  const heroes: Hero[] = [];

  for (const slot of roster) {
    const player = slot.playerId ? getPlayer(slot.playerId) : undefined;
    if (!player) {
      continue;
    }
    players.push(player);

    const assignment = heroAssignments.find((a) => a.playerId === player.id);
    const hero = assignment ? getHero(assignment.heroId) : undefined;
    if (hero) {
      heroes.push(hero);
    }
  }

  // Player rating
  const playerRating = average(players.map((p) => p.rating));

  // Comfort
  const comfortValues = heroAssignments.map((a) =>
    getComfort(a.playerId, a.heroId)
  );
  const comfort = average(comfortValues);

  // Role fit
  const roleFitValues = roster
    .filter((slot) => slot.playerId !== null)
    .map((slot) => {
      const player = getPlayer(slot.playerId!);
      return player ? getRoleFit(player, slot.position) : 0;
    });
  const roleFit = average(roleFitValues);

  // Composition
  const composition = computeCompositionScore(heroes);

  // Counter
  const counter = computeCounterScore(heroes, opponentHeroes);

  // Synergy
  const synergy = computeSynergyScore(heroes);

  return {
    playerRating: clamp(playerRating),
    comfort: clamp(comfort),
    roleFit: clamp(roleFit),
    composition: clamp(composition),
    counter: clamp(counter),
    synergy: clamp(synergy),
  };
}

/** Compute the overall team score from a breakdown. */
export function computeTeamScore(breakdown: ScoreBreakdown): number {
  const score =
    breakdown.playerRating * TEAM_WEIGHTS.playerRating +
    breakdown.comfort * TEAM_WEIGHTS.comfort +
    breakdown.roleFit * TEAM_WEIGHTS.roleFit +
    breakdown.composition * TEAM_WEIGHTS.composition +
    breakdown.counter * TEAM_WEIGHTS.counter +
    breakdown.synergy * TEAM_WEIGHTS.synergy;

  return clamp(score);
}

/** Compute win probability from two team scores. */
export function computeWinProbability(
  userScore: number,
  opponentScore: number
): number {
  const diff = userScore - opponentScore;
  // Logistic function mapping score difference to a 0-100 probability.
  const probability = 100 / (1 + Math.exp(-diff / 8));
  return clamp(probability);
}

/** Generate match events for the simulation. */
function generateEvents(
  random: () => number,
  userScore: number,
  opponentScore: number
): MatchEvent[] {
  const events: MatchEvent[] = [];
  const userStrength = userScore / (userScore + opponentScore);

  for (let minute = 5; minute <= 45; minute += 5) {
    const roll = random();
    if (roll < 0.6) {
      const userWon = random() < userStrength;
      events.push({
        minute,
        type: "kill",
        description: userWon
          ? "Your team secured a kill."
          : "The opponent secured a kill.",
        team: userWon ? "user" : "opponent",
      });
    } else if (roll < 0.8) {
      const userWon = random() < userStrength;
      events.push({
        minute,
        type: "objective",
        description: userWon
          ? "Your team took an objective."
          : "The opponent took an objective.",
        team: userWon ? "user" : "opponent",
      });
    } else {
      events.push({
        minute,
        type: "teamfight",
        description: "A teamfight broke out.",
        team: random() < userStrength ? "user" : "opponent",
      });
    }
  }

  return events;
}

/** Generate strengths and weaknesses from a breakdown. */
function generateAnalysis(breakdown: ScoreBreakdown): {
  strengths: string[];
  weaknesses: string[];
} {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (breakdown.playerRating >= 80) {
    strengths.push("Elite player ratings give your team a strong edge.");
  } else if (breakdown.playerRating < 65) {
    weaknesses.push("Below-average player ratings may hold your team back.");
  }

  if (breakdown.comfort >= 80) {
    strengths.push("High player-hero comfort boosts performance.");
  } else if (breakdown.comfort < 60) {
    weaknesses.push("Low player-hero comfort hurts consistency.");
  }

  if (breakdown.roleFit >= 90) {
    strengths.push("Every player is in their ideal role.");
  } else if (breakdown.roleFit < 70) {
    weaknesses.push("Some players are off-role, reducing their impact.");
  }

  if (breakdown.composition >= 75) {
    strengths.push("Well-balanced hero composition.");
  } else if (breakdown.composition < 55) {
    weaknesses.push("Weak hero composition leaves gaps in teamfight.");
  }

  if (breakdown.counter >= 60) {
    strengths.push("Strong hero counter matchups against the opponent.");
  } else if (breakdown.counter < 45) {
    weaknesses.push("Your heroes are countered by the opponent lineup.");
  }

  if (breakdown.synergy >= 70) {
    strengths.push("Great hero synergy across the lineup.");
  }

  if (strengths.length === 0) {
    strengths.push("A balanced, workmanlike performance.");
  }
  if (weaknesses.length === 0) {
    weaknesses.push("No major weaknesses identified.");
  }

  return { strengths, weaknesses };
}

/**
 * Simulate a single match.
 *
 * The simulation is deterministic for a given seed and runs exactly once.
 */
export function simulateMatch(
  seed: string,
  userRoster: RosterSlot[],
  userHeroAssignments: HeroAssignment[],
  opponent: OpponentRoster
): MatchResult {
  const start = performance.now();
  const random = createSeededRandom(deriveSubSeed(seed, "simulation"));

  const opponentHeroes = opponent.heroAssignments
    .map((a) => getHero(a.heroId))
    .filter((h): h is Hero => h !== undefined);

  const userBreakdown = computeTeamBreakdown(
    userRoster,
    userHeroAssignments,
    opponentHeroes
  );
  const opponentBreakdown = computeTeamBreakdown(
    opponent.slots,
    opponent.heroAssignments,
    userHeroAssignments
      .map((a) => getHero(a.heroId))
      .filter((h): h is Hero => h !== undefined)
  );

  const userTeamScore = computeTeamScore(userBreakdown);
  const opponentTeamScore = computeTeamScore(opponentBreakdown);

  let winProbability = computeWinProbability(userTeamScore, opponentTeamScore);

  // Controlled randomness: nudge the win probability slightly.
  const randomNudge = (random() - 0.5) * 6;
  winProbability = clamp(winProbability + randomNudge);

  const victory = random() * 100 < winProbability;

  const events = generateEvents(random, userTeamScore, opponentTeamScore);
  const { strengths, weaknesses } = generateAnalysis(userBreakdown);

  const durationMs = performance.now() - start;

  return {
    victory,
    userTeamScore: clamp(userTeamScore),
    opponentTeamScore: clamp(opponentTeamScore),
    winProbability: clamp(winProbability),
    userBreakdown,
    opponentBreakdown,
    strengths,
    weaknesses,
    events,
    simulatedAt: Date.now(),
    durationMs,
  };
}
