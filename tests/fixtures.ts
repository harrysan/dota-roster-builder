import type {
  ComfortEntry,
  Hero,
  MatchupEntry,
  Position,
  ProPlayer,
} from "../game/types/domain";
import type { GameDataset } from "../game/data/registry";
import { setDataset } from "../game/data/registry";
import { priceFromRating } from "../game/data/players";

/**
 * Test fixture dataset.
 *
 * Populates the data registry with a deterministic dataset that mirrors the
 * original static data (same player/hero id scheme and comfort values) so the
 * engine tests can run without hitting the OpenDota API.
 */

const TIERS: Record<string, { rating: number; confidence: number }> = {
  elite: { rating: 95, confidence: 95 },
  "top-a": { rating: 88, confidence: 90 },
  "top-b": { rating: 84, confidence: 88 },
  "strong-a": { rating: 78, confidence: 82 },
  "strong-b": { rating: 75, confidence: 80 },
  "value-a": { rating: 68, confidence: 72 },
  "value-b": { rating: 65, confidence: 70 },
  "budget-a": { rating: 58, confidence: 62 },
  "budget-b": { rating: 54, confidence: 58 },
};

const TIER_KEYS = Object.keys(TIERS);

/** Build the player list: 9 players per position (1-5). */
function buildPlayers(): ProPlayer[] {
  const players: ProPlayer[] = [];
  for (let pos = 1; pos <= 5; pos++) {
    for (const tier of TIER_KEYS) {
      const { rating, confidence } = TIERS[tier]!;
      players.push({
        id: `p${pos}-${tier}`,
        nickname: `Player ${pos}-${tier}`,
        team: "Test Team",
        primaryPosition: pos as Position,
        rating,
        confidence,
        price: priceFromRating(rating),
      });
    }
  }
  return players;
}

/** Hero ids used across the tests, mapped to their position. */
const HERO_DEFS: { id: string; position: Position }[] = [
  { id: "h-faceless", position: 1 },
  { id: "h-juggernaut", position: 1 },
  { id: "h-troll", position: 1 },
  { id: "h-luna", position: 1 },
  { id: "h-medusa", position: 1 },
  { id: "h-spectre", position: 1 },
  { id: "h-antimage", position: 1 },
  { id: "h-storm", position: 2 },
  { id: "h-puck", position: 2 },
  { id: "h-ember", position: 2 },
  { id: "h-voidspirit", position: 2 },
  { id: "h-zeus", position: 2 },
  { id: "h-invoker", position: 2 },
  { id: "h-qop", position: 2 },
  { id: "h-mars", position: 3 },
  { id: "h-doom", position: 3 },
  { id: "h-tide", position: 3 },
  { id: "h-axe", position: 3 },
  { id: "h-centaur", position: 3 },
  { id: "h-underlord", position: 3 },
  { id: "h-brew", position: 3 },
  { id: "h-earthshaker", position: 4 },
  { id: "h-sandking", position: 4 },
  { id: "h-tiny", position: 4 },
  { id: "h-tusk", position: 4 },
  { id: "h-clock", position: 4 },
  { id: "h-mirana", position: 4 },
  { id: "h-hoodwink", position: 4 },
  { id: "h-crystal", position: 5 },
  { id: "h-shadow", position: 5 },
  { id: "h-lion", position: 5 },
  { id: "h-witch", position: 5 },
  { id: "h-dazzle", position: 5 },
  { id: "h-omni", position: 5 },
  { id: "h-oracle", position: 5 },
];

/** Explicit composition values for heroes used in the scoring tests. */
const COMPOSITION_OVERRIDES: Record<string, Hero["composition"]> = {
  // Balanced lineup: strong initiation, disable, teamfight, and save.
  "h-faceless": {
    teamfight: 75,
    initiation: 60,
    disable: 55,
    scaling: 80,
    objective: 65,
    waveClear: 60,
    save: 50,
  },
  "h-mars": {
    teamfight: 80,
    initiation: 75,
    disable: 65,
    scaling: 55,
    objective: 70,
    waveClear: 55,
    save: 55,
  },
  "h-earthshaker": {
    teamfight: 70,
    initiation: 80,
    disable: 75,
    scaling: 50,
    objective: 60,
    waveClear: 55,
    save: 60,
  },
  "h-crystal": {
    teamfight: 60,
    initiation: 55,
    disable: 80,
    scaling: 45,
    objective: 55,
    waveClear: 50,
    save: 75,
  },
  "h-storm": {
    teamfight: 65,
    initiation: 60,
    disable: 55,
    scaling: 75,
    objective: 55,
    waveClear: 65,
    save: 50,
  },
  // Weak lineup: low initiation/disable/objective.
  "h-antimage": {
    teamfight: 45,
    initiation: 30,
    disable: 25,
    scaling: 80,
    objective: 40,
    waveClear: 45,
    save: 30,
  },
  "h-qop": {
    teamfight: 50,
    initiation: 45,
    disable: 30,
    scaling: 65,
    objective: 40,
    waveClear: 50,
    save: 30,
  },
  "h-brew": {
    teamfight: 55,
    initiation: 50,
    disable: 45,
    scaling: 50,
    objective: 45,
    waveClear: 45,
    save: 40,
  },
  "h-hoodwink": {
    teamfight: 45,
    initiation: 40,
    disable: 35,
    scaling: 55,
    objective: 40,
    waveClear: 50,
    save: 35,
  },
  "h-oracle": {
    teamfight: 50,
    initiation: 30,
    disable: 30,
    scaling: 45,
    objective: 40,
    waveClear: 40,
    save: 80,
  },
};

/** Build the hero list with a deterministic composition. */
function buildHeroes(): Hero[] {
  return HERO_DEFS.map((def, index) => {
    const override = COMPOSITION_OVERRIDES[def.id];
    const composition = override ?? {
      teamfight: 50 + (index % 40),
      initiation: 40 + (index % 40),
      disable: 40 + (index % 40),
      scaling: 50 + (index % 40),
      objective: 45 + (index % 40),
      waveClear: 45 + (index % 40),
      save: 40 + (index % 40),
    };
    return {
      id: def.id,
      name: def.id.replace("h-", ""),
      positions: [def.position],
      meta: 60 + (index % 30),
      composition,
    };
  });
}
/** Comfort values the tests rely on. */
const COMFORT_OVERRIDES: [string, string, number][] = [
  ["p1-elite", "h-faceless", 92],
  ["p1-budget-a", "h-faceless", 68],
];

/** Build comfort entries (compatible -> 55, incompatible -> 30 by default). */
function buildComfort(players: ProPlayer[], heroes: Hero[]): ComfortEntry[] {
  const entries: ComfortEntry[] = [];
  for (const player of players) {
    for (const hero of heroes) {
      const compatible = hero.positions.includes(player.primaryPosition);
      const override = COMFORT_OVERRIDES.find(
        ([pid, hid]) => pid === player.id && hid === hero.id
      );
      const comfort = override ? override[2] : compatible ? 55 : 30;
      entries.push({ playerId: player.id, heroId: hero.id, comfort });
    }
  }
  return entries;
}

/** Non-neutral matchup advantages the tests rely on. */
const MATCHUP_OVERRIDES: [string, string, number][] = [
  // h-faceless counters h-troll.
  ["h-faceless", "h-troll", 65],
];

/** Build matchup entries (neutral by default). */
function buildMatchups(heroes: Hero[]): MatchupEntry[] {
  const entries: MatchupEntry[] = [];
  for (const hero of heroes) {
    for (const other of heroes) {
      if (hero.id === other.id) {
        continue;
      }
      const override = MATCHUP_OVERRIDES.find(
        ([hid, oid]) => hid === hero.id && oid === other.id
      );
      entries.push({
        heroId: hero.id,
        counters: other.id,
        advantage: override ? override[2] : 50,
      });
    }
  }
  return entries;
}

/** Populate the registry with the test dataset. */
export function loadTestDataset(): GameDataset {
  const players = buildPlayers();
  const heroes = buildHeroes();
  const comfort = buildComfort(players, heroes);
  const matchups = buildMatchups(heroes);
  const dataset: GameDataset = { players, heroes, comfort, matchups };
  setDataset(dataset);
  return dataset;
}
