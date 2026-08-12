import {
  getComfort as registryGetComfort,
  getTopComfortHeroes as registryGetTopComfortHeroes,
} from "./registry";

/**
 * Player-hero comfort data access.
 *
 * Comfort data is loaded dynamically from the OpenDota API and stored in the
 * data registry. These helpers delegate to the registry so the rest of the
 * engine and UI can keep using the same lookup functions.
 */

/** Get the comfort score for a player-hero pair. */
export function getComfort(playerId: string, heroId: string): number {
  return registryGetComfort(playerId, heroId);
}

/** Get the top comfort heroes for a player, sorted descending. */
export function getTopComfortHeroes(
  playerId: string,
  limit = 3
): { heroId: string; comfort: number }[] {
  return registryGetTopComfortHeroes(playerId, limit);
}
