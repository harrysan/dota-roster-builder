import type {
  Position,
  ProPlayer,
  RosterError,
  RosterSlot,
} from "../types/domain";
import { getPlayer } from "../data/players";

/** Default budget for a match. */
export const DEFAULT_BUDGET = 70;

/** The five positions in a Dota roster. */
export const POSITIONS: Position[] = [1, 2, 3, 4, 5];

/** Create an empty roster with all five positions unfilled. */
export function createEmptyRoster(): RosterSlot[] {
  return POSITIONS.map((position) => ({ position, playerId: null }));
}

/** Get the total gold spent on a roster. */
export function getRosterPrice(roster: RosterSlot[]): number {
  return roster.reduce((sum, slot) => {
    if (!slot.playerId) {
      return sum;
    }
    const player = getPlayer(slot.playerId);
    return sum + (player ? player.price : 0);
  }, 0);
}

/** Get the gold remaining given a budget and roster. */
export function getGoldRemaining(budget: number, roster: RosterSlot[]): number {
  return budget - getRosterPrice(roster);
}

/** Check whether every position is filled. */
export function isRosterComplete(roster: RosterSlot[]): boolean {
  return POSITIONS.every((position) =>
    roster.some((slot) => slot.position === position && slot.playerId !== null)
  );
}

/** Get the player ids currently in the roster. */
export function getSelectedPlayerIds(roster: RosterSlot[]): string[] {
  return roster
    .filter((slot) => slot.playerId !== null)
    .map((slot) => slot.playerId as string);
}

/**
 * Check whether a player can play a given position.
 * A player can play their primary or secondary position.
 */
export function canPlayPosition(
  player: ProPlayer,
  position: Position
): boolean {
  return (
    player.primaryPosition === position || player.secondaryPosition === position
  );
}

/**
 * Role fit score for a player in a position.
 *   - Primary position -> 100
 *   - Secondary position -> 85
 *   - Out of position -> 55
 */
export function getRoleFit(player: ProPlayer, position: Position): number {
  if (player.primaryPosition === position) {
    return 100;
  }
  if (player.secondaryPosition === position) {
    return 85;
  }
  return 55;
}

/**
 * Validate a roster against the MVP rules.
 * Returns a list of errors explaining why the roster is invalid.
 */
export function validateRoster(
  roster: RosterSlot[],
  budget: number = DEFAULT_BUDGET
): RosterError[] {
  const errors: RosterError[] = [];

  // 1. All positions filled
  for (const position of POSITIONS) {
    const slot = roster.find((s) => s.position === position);
    if (!slot || slot.playerId === null) {
      errors.push({
        code: "position_empty",
        message: `Position ${position} is not filled.`,
        position,
      });
    }
  }

  // 2. No duplicate positions
  const seenPositions = new Set<Position>();
  for (const slot of roster) {
    if (seenPositions.has(slot.position)) {
      errors.push({
        code: "duplicate_position",
        message: `Position ${slot.position} is filled more than once.`,
        position: slot.position,
      });
    }
    seenPositions.add(slot.position);
  }

  // 3. No duplicate players
  const seenPlayers = new Set<string>();
  for (const slot of roster) {
    if (slot.playerId === null) {
      continue;
    }
    if (seenPlayers.has(slot.playerId)) {
      errors.push({
        code: "duplicate_player",
        message: `Player ${slot.playerId} is selected more than once.`,
        playerId: slot.playerId,
      });
    }
    seenPlayers.add(slot.playerId);
  }

  // 4. Player exists and can play the position
  for (const slot of roster) {
    if (slot.playerId === null) {
      continue;
    }
    const player = getPlayer(slot.playerId);
    if (!player) {
      errors.push({
        code: "player_not_found",
        message: `Player ${slot.playerId} does not exist.`,
        playerId: slot.playerId,
      });
      continue;
    }
    if (!canPlayPosition(player, slot.position)) {
      errors.push({
        code: "wrong_position",
        message: `Player ${player.nickname} cannot play position ${slot.position}.`,
        position: slot.position,
        playerId: slot.playerId,
      });
    }
  }

  // 5. Total price does not exceed budget
  const total = getRosterPrice(roster);
  if (total > budget) {
    errors.push({
      code: "over_budget",
      message: `Roster costs ${total} gold, exceeding the ${budget} gold budget.`,
    });
  }

  return errors;
}

/** Check whether a roster is valid (no errors). */
export function isRosterValid(
  roster: RosterSlot[],
  budget: number = DEFAULT_BUDGET
): boolean {
  return validateRoster(roster, budget).length === 0;
}

/**
 * Check whether a player can be added to a roster slot.
 * Returns an error message or null if the selection is allowed.
 */
export function canSelectPlayer(
  roster: RosterSlot[],
  position: Position,
  playerId: string,
  budget: number = DEFAULT_BUDGET
): string | null {
  const player = getPlayer(playerId);
  if (!player) {
    return "Player does not exist.";
  }

  // Position already filled
  const existing = roster.find((s) => s.position === position);
  if (existing && existing.playerId !== null) {
    return "Position already filled.";
  }

  // Player already selected elsewhere
  if (getSelectedPlayerIds(roster).includes(playerId)) {
    return "Player already selected.";
  }

  // Player does not support this position
  if (!canPlayPosition(player, position)) {
    return "Player does not support this position.";
  }

  // Insufficient gold
  const projected = getRosterPrice(roster) + player.price;
  if (projected > budget) {
    return "Insufficient gold.";
  }

  return null;
}
