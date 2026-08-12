import type { ComfortEntry } from "../types/domain";
import { getHero, HEROES } from "./heroes";
import { getPlayer } from "./players";

/**
 * Player-hero comfort data.
 *
 * Not every combination has explicit data. When data is missing, use the
 * fallback rules:
 *   - Hero is compatible with the player's position -> 45
 *   - Hero is not compatible -> 25
 */

export const COMFORT: ComfortEntry[] = [
  // Position 1 comfort
  { playerId: "p1-elite", heroId: "h-faceless", comfort: 92 },
  { playerId: "p1-elite", heroId: "h-spectre", comfort: 88 },
  { playerId: "p1-elite", heroId: "h-medusa", comfort: 85 },
  { playerId: "p1-top-a", heroId: "h-troll", comfort: 90 },
  { playerId: "p1-top-a", heroId: "h-luna", comfort: 86 },
  { playerId: "p1-top-b", heroId: "h-juggernaut", comfort: 89 },
  { playerId: "p1-top-b", heroId: "h-antimage", comfort: 84 },
  { playerId: "p1-strong-a", heroId: "h-luna", comfort: 82 },
  { playerId: "p1-strong-a", heroId: "h-juggernaut", comfort: 80 },
  { playerId: "p1-strong-b", heroId: "h-spectre", comfort: 83 },
  { playerId: "p1-strong-b", heroId: "h-faceless", comfort: 78 },
  { playerId: "p1-value-a", heroId: "h-medusa", comfort: 76 },
  { playerId: "p1-value-a", heroId: "h-troll", comfort: 74 },
  { playerId: "p1-value-b", heroId: "h-antimage", comfort: 77 },
  { playerId: "p1-value-b", heroId: "h-juggernaut", comfort: 72 },
  { playerId: "p1-budget-a", heroId: "h-luna", comfort: 70 },
  { playerId: "p1-budget-a", heroId: "h-faceless", comfort: 68 },
  { playerId: "p1-budget-b", heroId: "h-spectre", comfort: 71 },
  { playerId: "p1-budget-b", heroId: "h-medusa", comfort: 66 },

  // Position 2 comfort
  { playerId: "p2-elite", heroId: "h-storm", comfort: 91 },
  { playerId: "p2-elite", heroId: "h-puck", comfort: 87 },
  { playerId: "p2-top-a", heroId: "h-puck", comfort: 90 },
  { playerId: "p2-top-a", heroId: "h-ember", comfort: 85 },
  { playerId: "p2-top-b", heroId: "h-storm", comfort: 86 },
  { playerId: "p2-top-b", heroId: "h-voidspirit", comfort: 82 },
  { playerId: "p2-strong-a", heroId: "h-zeus", comfort: 81 },
  { playerId: "p2-strong-a", heroId: "h-invoker", comfort: 79 },
  { playerId: "p2-strong-b", heroId: "h-qop", comfort: 80 },
  { playerId: "p2-strong-b", heroId: "h-ember", comfort: 76 },
  { playerId: "p2-value-a", heroId: "h-invoker", comfort: 75 },
  { playerId: "p2-value-a", heroId: "h-zeus", comfort: 73 },
  { playerId: "p2-value-b", heroId: "h-voidspirit", comfort: 74 },
  { playerId: "p2-value-b", heroId: "h-qop", comfort: 71 },
  { playerId: "p2-budget-a", heroId: "h-zeus", comfort: 69 },
  { playerId: "p2-budget-a", heroId: "h-storm", comfort: 67 },
  { playerId: "p2-budget-b", heroId: "h-qop", comfort: 68 },
  { playerId: "p2-budget-b", heroId: "h-puck", comfort: 65 },

  // Position 3 comfort
  { playerId: "p3-elite", heroId: "h-mars", comfort: 90 },
  { playerId: "p3-elite", heroId: "h-doom", comfort: 86 },
  { playerId: "p3-top-a", heroId: "h-tide", comfort: 88 },
  { playerId: "p3-top-a", heroId: "h-mars", comfort: 84 },
  { playerId: "p3-top-b", heroId: "h-axe", comfort: 87 },
  { playerId: "p3-top-b", heroId: "h-doom", comfort: 83 },
  { playerId: "p3-strong-a", heroId: "h-centaur", comfort: 81 },
  { playerId: "p3-strong-a", heroId: "h-tide", comfort: 78 },
  { playerId: "p3-strong-b", heroId: "h-underlord", comfort: 80 },
  { playerId: "p3-strong-b", heroId: "h-brew", comfort: 76 },
  { playerId: "p3-value-a", heroId: "h-brew", comfort: 74 },
  { playerId: "p3-value-a", heroId: "h-axe", comfort: 72 },
  { playerId: "p3-value-b", heroId: "h-centaur", comfort: 73 },
  { playerId: "p3-value-b", heroId: "h-underlord", comfort: 70 },
  { playerId: "p3-budget-a", heroId: "h-doom", comfort: 69 },
  { playerId: "p3-budget-a", heroId: "h-mars", comfort: 66 },
  { playerId: "p3-budget-b", heroId: "h-tide", comfort: 67 },
  { playerId: "p3-budget-b", heroId: "h-brew", comfort: 64 },

  // Position 4 comfort
  { playerId: "p4-elite", heroId: "h-earthshaker", comfort: 89 },
  { playerId: "p4-elite", heroId: "h-sandking", comfort: 85 },
  { playerId: "p4-top-a", heroId: "h-tiny", comfort: 87 },
  { playerId: "p4-top-a", heroId: "h-tusk", comfort: 83 },
  { playerId: "p4-top-b", heroId: "h-clock", comfort: 84 },
  { playerId: "p4-top-b", heroId: "h-earthshaker", comfort: 80 },
  { playerId: "p4-strong-a", heroId: "h-sandking", comfort: 81 },
  { playerId: "p4-strong-a", heroId: "h-mirana", comfort: 77 },
  { playerId: "p4-strong-b", heroId: "h-hoodwink", comfort: 79 },
  { playerId: "p4-strong-b", heroId: "h-tusk", comfort: 75 },
  { playerId: "p4-value-a", heroId: "h-mirana", comfort: 73 },
  { playerId: "p4-value-a", heroId: "h-tiny", comfort: 71 },
  { playerId: "p4-value-b", heroId: "h-hoodwink", comfort: 72 },
  { playerId: "p4-value-b", heroId: "h-clock", comfort: 69 },
  { playerId: "p4-budget-a", heroId: "h-tusk", comfort: 68 },
  { playerId: "p4-budget-a", heroId: "h-sandking", comfort: 65 },
  { playerId: "p4-budget-b", heroId: "h-earthshaker", comfort: 66 },
  { playerId: "p4-budget-b", heroId: "h-mirana", comfort: 63 },

  // Position 5 comfort
  { playerId: "p5-elite", heroId: "h-crystal", comfort: 88 },
  { playerId: "p5-elite", heroId: "h-shadow", comfort: 84 },
  { playerId: "p5-top-a", heroId: "h-lion", comfort: 86 },
  { playerId: "p5-top-a", heroId: "h-witch", comfort: 82 },
  { playerId: "p5-top-b", heroId: "h-shadow", comfort: 83 },
  { playerId: "p5-top-b", heroId: "h-dazzle", comfort: 79 },
  { playerId: "p5-strong-a", heroId: "h-omni", comfort: 80 },
  { playerId: "p5-strong-a", heroId: "h-crystal", comfort: 76 },
  { playerId: "p5-strong-b", heroId: "h-oracle", comfort: 78 },
  { playerId: "p5-strong-b", heroId: "h-witch", comfort: 74 },
  { playerId: "p5-value-a", heroId: "h-dazzle", comfort: 72 },
  { playerId: "p5-value-a", heroId: "h-lion", comfort: 70 },
  { playerId: "p5-value-b", heroId: "h-oracle", comfort: 71 },
  { playerId: "p5-value-b", heroId: "h-omni", comfort: 68 },
  { playerId: "p5-budget-a", heroId: "h-witch", comfort: 67 },
  { playerId: "p5-budget-a", heroId: "h-shadow", comfort: 64 },
  { playerId: "p5-budget-b", heroId: "h-crystal", comfort: 65 },
  { playerId: "p5-budget-b", heroId: "h-lion", comfort: 62 },
];

/**
 * Get the comfort score for a player-hero pair.
 *
 * Uses explicit data if available, otherwise applies the fallback:
 *   - Hero compatible with the player's position -> 55
 *   - Hero not compatible -> 30
 *
 * The fallback values are deliberately moderate (not too punishing) so that
 * picking a hero without explicit comfort data is still viable, while
 * explicit comfort data remains a meaningful advantage.
 */
export function getComfort(playerId: string, heroId: string): number {
  const entry = COMFORT.find(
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

  const candidates = HEROES.filter(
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
