import type { MatchupEntry } from "../types/domain";

/**
 * Hero matchup data.
 *
 * Only significant matchups are stored. When a matchup is not present,
 * a neutral value (50) is used.
 *
 * `heroId` is the hero that has an advantage over `counters`.
 */

export const MATCHUPS: MatchupEntry[] = [
  // Carry vs carry
  { heroId: "h-faceless", counters: "h-troll", advantage: 65 },
  { heroId: "h-faceless", counters: "h-spectre", advantage: 60 },
  { heroId: "h-medusa", counters: "h-juggernaut", advantage: 62 },
  { heroId: "h-spectre", counters: "h-antimage", advantage: 68 },
  { heroId: "h-antimage", counters: "h-medusa", advantage: 66 },
  { heroId: "h-troll", counters: "h-luna", advantage: 58 },

  // Mid counters
  { heroId: "h-storm", counters: "h-zeus", advantage: 64 },
  { heroId: "h-puck", counters: "h-storm", advantage: 62 },
  { heroId: "h-ember", counters: "h-qop", advantage: 60 },
  { heroId: "h-voidspirit", counters: "h-invoker", advantage: 58 },
  { heroId: "h-invoker", counters: "h-ember", advantage: 61 },
  { heroId: "h-zeus", counters: "h-puck", advantage: 55 },

  // Offlane counters
  { heroId: "h-mars", counters: "h-axe", advantage: 63 },
  { heroId: "h-axe", counters: "h-tide", advantage: 60 },
  { heroId: "h-doom", counters: "h-mars", advantage: 65 },
  { heroId: "h-tide", counters: "h-centaur", advantage: 57 },
  { heroId: "h-brew", counters: "h-underlord", advantage: 56 },
  { heroId: "h-centaur", counters: "h-doom", advantage: 59 },

  // Support counters
  { heroId: "h-earthshaker", counters: "h-mirana", advantage: 62 },
  { heroId: "h-sandking", counters: "h-hoodwink", advantage: 58 },
  { heroId: "h-tiny", counters: "h-tusk", advantage: 56 },
  { heroId: "h-clock", counters: "h-sandking", advantage: 60 },

  // Hard support counters
  { heroId: "h-shadow", counters: "h-crystal", advantage: 61 },
  { heroId: "h-lion", counters: "h-oracle", advantage: 59 },
  { heroId: "h-dazzle", counters: "h-shadow", advantage: 57 },
  { heroId: "h-oracle", counters: "h-lion", advantage: 60 },
  { heroId: "h-witch", counters: "h-dazzle", advantage: 55 },
  { heroId: "h-omni", counters: "h-witch", advantage: 56 },

  // Cross-role counters
  { heroId: "h-faceless", counters: "h-storm", advantage: 55 },
  { heroId: "h-antimage", counters: "h-storm", advantage: 63 },
  { heroId: "h-axe", counters: "h-spectre", advantage: 58 },
  { heroId: "h-doom", counters: "h-storm", advantage: 64 },
  { heroId: "h-earthshaker", counters: "h-faceless", advantage: 57 },
  { heroId: "h-lion", counters: "h-faceless", advantage: 55 },
];

/** Neutral advantage used when no matchup data exists. */
export const NEUTRAL_MATCHUP = 50;

/**
 * Get the matchup advantage of `heroId` against `counterHeroId`.
 * Returns the neutral value (50) when no data is available.
 */
export function getMatchupAdvantage(
  heroId: string,
  counterHeroId: string
): number {
  const entry = MATCHUPS.find(
    (m) => m.heroId === heroId && m.counters === counterHeroId
  );
  return entry ? entry.advantage : NEUTRAL_MATCHUP;
}
