import type { Position } from "~/../game/types/domain";

/** Human-readable labels for each position. */
export const POSITION_LABELS: Record<Position, string> = {
  1: "Carry",
  2: "Mid",
  3: "Offlane",
  4: "Soft Support",
  5: "Hard Support",
};

/** Short labels for compact displays. */
export const POSITION_SHORT: Record<Position, string> = {
  1: "Pos 1",
  2: "Pos 2",
  3: "Pos 3",
  4: "Pos 4",
  5: "Pos 5",
};

/** Difficulty labels. */
export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Easy",
  normal: "Normal",
  hard: "Hard",
};

/** Format a gold amount, trimming trailing zeros. */
export function formatGold(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Format a score to a whole number. */
export function formatScore(value: number): string {
  return Math.round(value).toString();
}

/** Format a win probability as a percentage. */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
