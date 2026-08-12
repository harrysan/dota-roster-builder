import {
  getMatchupAdvantage as registryGetMatchupAdvantage,
  NEUTRAL_MATCHUP,
} from "./registry";

/**
 * Hero matchup data access.
 *
 * Matchup data is loaded dynamically from the OpenDota API and stored in the
 * data registry. These helpers delegate to the registry so the rest of the
 * engine and UI can keep using the same lookup functions.
 */

/** Neutral advantage used when no matchup data exists. */
export { NEUTRAL_MATCHUP };

/**
 * Get the matchup advantage of `heroId` against `counterHeroId`.
 * Returns the neutral value (50) when no data is available.
 */
export function getMatchupAdvantage(
  heroId: string,
  counterHeroId: string
): number {
  return registryGetMatchupAdvantage(heroId, counterHeroId);
}
