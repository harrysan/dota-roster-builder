import type { ProPlayer } from "../types/domain";
import {
  getPlayer as registryGetPlayer,
  playersByPosition as registryPlayersByPosition,
} from "./registry";

/**
 * Player data access.
 *
 * Player data is loaded dynamically from the OpenDota API and stored in the
 * data registry. These helpers delegate to the registry so the rest of the
 * engine and UI can keep using the same lookup functions.
 */

/** Derive a gold price from a rating (0-100). */
export function priceFromRating(rating: number): number {
  // Linear mapping: rating 50 -> 5 gold, rating 97 -> 24 gold
  const price = 5 + ((rating - 50) / (97 - 50)) * (24 - 5);
  return Math.round(price * 10) / 10;
}

/** Look up a player by id. */
export function getPlayer(id: string): ProPlayer | undefined {
  return registryGetPlayer(id);
}

/** Group players by position (primary + secondary). */
export function playersByPosition(position: number): ProPlayer[] {
  return registryPlayersByPosition(position);
}
