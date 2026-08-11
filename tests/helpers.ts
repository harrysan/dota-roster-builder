import type { HeroAssignment, RosterSlot } from "../game/types/domain";
import { getPlayer } from "../game/data/players";
import { getHero } from "../game/data/heroes";

/** Build a roster from player ids, one per position 1-5. */
export function buildRoster(playerIds: string[]): RosterSlot[] {
  return playerIds.map((playerId, index) => ({
    position: (index + 1) as 1 | 2 | 3 | 4 | 5,
    playerId,
  }));
}

/** Build hero assignments pairing each player with a hero. */
export function buildHeroAssignments(
  playerIds: string[],
  heroIds: string[]
): HeroAssignment[] {
  return playerIds.map((playerId, index) => ({
    playerId,
    heroId: heroIds[index]!,
  }));
}

/** Get a valid hero for a given position. */
export function heroForPosition(position: number): string {
  const hero = getHero(
    `h-${
      position === 1
        ? "faceless"
        : position === 2
        ? "storm"
        : position === 3
        ? "mars"
        : position === 4
        ? "earthshaker"
        : "crystal"
    }`
  );
  return hero!.id;
}

/** Get a valid player for a given position. */
export function playerForPosition(position: number): string {
  const player = getPlayer(`p${position}-elite`);
  return player!.id;
}
