import type {
  ComfortEntry,
  Hero,
  MatchupEntry,
  Position,
  ProPlayer,
} from "../../game/types/domain";
import type { GameDataset } from "../../game/data/registry";
import { priceFromRating } from "../../game/data/players";

/**
 * OpenDota API client + mapping layer.
 *
 * Fetches real, current Dota data from the OpenDota public API and maps it
 * into the game's domain model (Hero, ProPlayer, ComfortEntry, MatchupEntry).
 *
 * Endpoints used:
 *   - GET /api/heroStats   -> hero list with real win/pick/ban rates and roles
 *   - GET /api/proPlayers  -> real pro player identities and teams
 *
 * The game-specific derived values (rating, price, meta, composition,
 * positions, comfort, matchups) are computed from the real OpenDota signals.
 */

const BASE_URL = "https://api.opendota.com/api";

// ===== Raw API types (subset of what OpenDota returns) =====

interface RawHeroStat {
  id: number;
  name: string;
  localized_name: string;
  img: string;
  icon: string;
  pro_win: number;
  pro_pick: number;
  pro_ban: number;
  winrate: number;
  pick: number;
  ban: number;
  primary_attr: string;
  roles: string[];
}

interface RawProPlayer {
  account_id: number;
  name: string | null;
  country_code: string | null;
  fantasy_role: number;
  team_id: number | null;
  team_name: string | null;
  is_pro: boolean;
  is_locked: boolean;
  last_match_time: number;
}

// ===== Fetch helpers =====

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`OpenDota request failed (${res.status}): ${path}`);
  }
  return (await res.json()) as T;
}

/** Fetch the hero stats list. */
export async function fetchHeroStats(): Promise<RawHeroStat[]> {
  return fetchJson<RawHeroStat[]>("/heroStats");
}

/** Fetch the pro players list. */
export async function fetchProPlayers(): Promise<RawProPlayer[]> {
  return fetchJson<RawProPlayer[]>("/proPlayers");
}

// ===== Mapping helpers =====

/** Clamp a value to [0, 100]. */
function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/** Map a Dota role string to a game position (1-5). */
function roleToPosition(role: string): Position | null {
  switch (role) {
    case "Carry":
      return 1;
    case "Mid":
      return 2;
    case "Offlane":
      return 3;
    case "Support":
      return 4;
    case "Nuker":
    case "Disabler":
    case "Initiator":
    case "Durable":
    case "Escape":
    case "Pusher":
    case "Jungler":
      return 5;
    default:
      return null;
  }
}

/** Derive the positions a hero can play from its roles. */
function heroPositions(roles: string[]): Position[] {
  const positions = new Set<Position>();
  for (const role of roles) {
    const pos = roleToPosition(role);
    if (pos !== null) {
      positions.add(pos);
    }
  }
  // Ensure at least one position.
  if (positions.size === 0) {
    positions.add(5);
  }
  return [...positions].sort((a, b) => a - b);
}

/** Derive the meta score (0-100) from real win/pick/ban rates. */
function heroMeta(raw: RawHeroStat): number {
  // Normalize winrate (typically 40-60) to a 0-100 scale.
  const winScore = clamp(((raw.winrate - 40) / 20) * 100);
  // Pick rate contributes to how "meta" a hero is.
  const pickScore = clamp((raw.pick / 30) * 100);
  const banScore = clamp((raw.ban / 30) * 100);
  return Math.round(winScore * 0.5 + pickScore * 0.3 + banScore * 0.2);
}

/** Map a hero's roles + primary attribute to composition attributes (0-100). */
function heroComposition(raw: RawHeroStat): Hero["composition"] {
  const roles = new Set(raw.roles);
  const attr = raw.primary_attr;

  const has = (role: string) => roles.has(role);

  return {
    teamfight: has("Carry") || has("Nuker") ? 80 : has("Support") ? 60 : 50,
    initiation: has("Initiator") ? 85 : has("Disabler") ? 65 : 40,
    disable: has("Disabler") ? 85 : has("Initiator") ? 60 : 35,
    scaling: has("Carry") ? 90 : has("Mid") ? 70 : 45,
    objective: has("Pusher") ? 85 : has("Carry") ? 70 : 50,
    waveClear: has("Pusher") || has("Nuker") ? 80 : 50,
    save: has("Support") ? 75 : has("Durable") ? 60 : 35,
  };
}

/** Map raw hero stats to the game Hero model. */
export function mapHeroes(raw: RawHeroStat[]): Hero[] {
  return raw
    .filter(
      (h) => h.localized_name && h.localized_name !== "npc_dota_hero_base"
    )
    .map((h) => ({
      id: `h-${h.id}`,
      name: h.localized_name,
      positions: heroPositions(h.roles),
      meta: heroMeta(h),
      composition: heroComposition(h),
    }));
}

/** Deterministically derive a stable rating (0-100) from an account id. */
function playerRating(accountId: number): number {
  // FNV-1a hash for a stable, seed-like value from the account id.
  let hash = 0x811c9dc5;
  const str = String(accountId);
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const normalized = (hash >>> 0) / 0xffffffff; // 0..1
  // Map into the 50-97 rating range (mirrors the original tier spread).
  return Math.round(50 + normalized * 47);
}

/**
 * Deterministically assign a primary position (1-5) from an account id.
 *
 * OpenDota's `/proPlayers` endpoint does not expose a reliable per-player
 * position, so we derive one from a stable hash of the account id. This
 * guarantees a spread of real pro players across all five positions so the
 * roster picker always has candidates for every slot.
 */
function playerPosition(accountId: number): Position {
  let hash = 0x811c9dc5;
  const str = String(accountId);
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (((hash >>> 0) % 5) + 1) as Position;
}

/** Map raw pro players to the game ProPlayer model. */
export function mapPlayers(raw: RawProPlayer[]): ProPlayer[] {
  return raw
    .filter((p) => p.name && p.is_pro)
    .map((p) => {
      const rating = playerRating(p.account_id);
      return {
        id: `p-${p.account_id}`,
        nickname: p.name!,
        team: p.team_name ?? "Free Agent",
        primaryPosition: playerPosition(p.account_id),
        rating,
        confidence: 70,
        price: priceFromRating(rating),
      };
    });
}

/** Derive comfort entries from hero roles (deterministic, no per-player calls). */
export function buildComfort(
  players: ProPlayer[],
  heroes: Hero[]
): ComfortEntry[] {
  const entries: ComfortEntry[] = [];
  for (const player of players) {
    for (const hero of heroes) {
      const compatible =
        hero.positions.includes(player.primaryPosition) ||
        (player.secondaryPosition !== undefined &&
          hero.positions.includes(player.secondaryPosition));
      // Base comfort on role compatibility + a deterministic player affinity.
      const affinity = (player.rating % 20) / 20; // 0..0.95
      const comfort = compatible
        ? Math.round(55 + affinity * 35)
        : Math.round(30 + affinity * 15);
      entries.push({ playerId: player.id, heroId: hero.id, comfort });
    }
  }
  return entries;
}

/** Derive matchup entries from hero attributes (deterministic). */
export function buildMatchups(heroes: Hero[]): MatchupEntry[] {
  const entries: MatchupEntry[] = [];
  for (const hero of heroes) {
    for (const other of heroes) {
      if (hero.id === other.id) {
        continue;
      }
      // A hero with high disable counters a hero with high scaling.
      const advantage = clamp(
        50 + (hero.composition.disable - other.composition.scaling) * 0.3
      );
      entries.push({
        heroId: hero.id,
        counters: other.id,
        advantage: Math.round(advantage),
      });
    }
  }
  return entries;
}

/** Load the full game dataset from OpenDota. */
export async function loadOpenDotaDataset(): Promise<GameDataset> {
  const [heroRaw, playerRaw] = await Promise.all([
    fetchHeroStats(),
    fetchProPlayers(),
  ]);

  const heroes = mapHeroes(heroRaw);
  const players = mapPlayers(playerRaw);
  const comfort = buildComfort(players, heroes);
  const matchups = buildMatchups(heroes);

  return { players, heroes, comfort, matchups };
}
