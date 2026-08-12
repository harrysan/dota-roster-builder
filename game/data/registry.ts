import type {
  ComfortEntry,
  Hero,
  MatchupEntry,
  Position,
  ProPlayer,
} from "../types/domain";

/**
 * Dynamic data registry.
 *
 * The game engine reads all player/hero/comfort/matchup data from this
 * registry instead of static module-level arrays. This allows the data to be
 * loaded at runtime (e.g. from the OpenDota API) while keeping the engine
 * framework-agnostic (no Vue/Nuxt/Pinia imports).
 *
 * The registry is populated via `setDataset(...)`. Until it is populated,
 * lookup functions return empty/neutral values.
 */

/** The full dataset the engine operates on. */
export interface GameDataset {
  players: ProPlayer[];
  heroes: Hero[];
  comfort: ComfortEntry[];
  matchups: MatchupEntry[];
}

/** An empty dataset (used before any data is loaded). */
export const EMPTY_DATASET: GameDataset = {
  players: [],
  heroes: [],
  comfort: [],
  matchups: [],
};

let dataset: GameDataset = EMPTY_DATASET;

/** Replace the entire dataset. */
export function setDataset(next: GameDataset): void {
  dataset = next;
}

/** Get the current dataset. */
export function getDataset(): GameDataset {
  return dataset;
}

/** Whether any data has been loaded yet. */
export function isDatasetLoaded(): boolean {
  return dataset.players.length > 0 || dataset.heroes.length > 0;
}

// ===== Players =====

/** Look up a player by id. */
export function getPlayer(id: string): ProPlayer | undefined {
  return dataset.players.find((p) => p.id === id);
}

/** Group players by position (primary + secondary). */
export function playersByPosition(position: number): ProPlayer[] {
  return dataset.players.filter(
    (p) => p.primaryPosition === position || p.secondaryPosition === position
  );
}

// ===== Heroes =====

/** Look up a hero by id. */
export function getHero(id: string): Hero | undefined {
  return dataset.heroes.find((h) => h.id === id);
}

/** Heroes that support a given position. */
export function heroesByPosition(position: number): Hero[] {
  return dataset.heroes.filter((h) =>
    h.positions.includes(position as Position)
  );
}

// ===== Comfort =====

/**
 * Get the comfort score for a player-hero pair.
 *
 * Uses explicit data if available, otherwise applies the fallback:
 *   - Hero compatible with the player's position -> 55
 *   - Hero not compatible -> 30
 */
export function getComfort(playerId: string, heroId: string): number {
  const entry = dataset.comfort.find(
    (c) => c.playerId === playerId && c.heroId === heroId
  );
  if (entry) {
    return entry.comfort;
  }

  const player = getPlayer(playerId);
  const hero = getHero(heroId);

  if (!player || !hero) {
    return 0;
  }

  const compatible =
    hero.positions.includes(player.primaryPosition) ||
    (player.secondaryPosition !== undefined &&
      hero.positions.includes(player.secondaryPosition));

  return compatible ? 55 : 30;
}

/** Get the top comfort heroes for a player, sorted descending. */
export function getTopComfortHeroes(
  playerId: string,
  limit = 3
): { heroId: string; comfort: number }[] {
  const player = getPlayer(playerId);
  if (!player) {
    return [];
  }

  const candidates = dataset.heroes.filter(
    (h) =>
      h.positions.includes(player.primaryPosition) ||
      (player.secondaryPosition !== undefined &&
        h.positions.includes(player.secondaryPosition))
  );

  return candidates
    .map((hero) => ({
      heroId: hero.id,
      comfort: getComfort(playerId, hero.id),
    }))
    .sort((a, b) => b.comfort - a.comfort)
    .slice(0, limit);
}

// ===== Matchups =====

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
  const entry = dataset.matchups.find(
    (m) => m.heroId === heroId && m.counters === counterHeroId
  );
  return entry ? entry.advantage : NEUTRAL_MATCHUP;
}
