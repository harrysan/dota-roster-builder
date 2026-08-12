import type { Hero } from "../types/domain";
import {
  getHero as registryGetHero,
  heroesByPosition as registryHeroesByPosition,
} from "./registry";

/**
 * Hero data access.
 *
 * Hero data is loaded dynamically from the OpenDota API and stored in the
 * data registry. These helpers delegate to the registry so the rest of the
 * engine and UI can keep using the same lookup functions.
 */

/** Look up a hero by id. */
export function getHero(id: string): Hero | undefined {
  return registryGetHero(id);
}

/** Heroes that support a given position. */
export function heroesByPosition(position: number): Hero[] {
  return registryHeroesByPosition(position);
}
