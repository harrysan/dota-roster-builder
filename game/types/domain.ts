/**
 * Domain model types for Dota Roster Builder.
 *
 * These types are framework-agnostic (no Vue/Nuxt/Pinia imports) so the
 * game engine can be tested in isolation and later moved to the backend.
 */

/** Core positions 1-5 in Dota. */
export type Position = 1 | 2 | 3 | 4 | 5;

/** The phases of a single match. */
export type GamePhase =
  | "setup"
  | "roster"
  | "confirm"
  | "hero"
  | "simulation"
  | "result";

/** Difficulty levels that influence the generated opponent. */
export type Difficulty = "easy" | "normal" | "hard";

/** A pro player available for selection. */
export interface ProPlayer {
  id: string;
  nickname: string;
  team: string;
  /** Primary position (1-5). */
  primaryPosition: Position;
  /** Optional secondary position. */
  secondaryPosition?: Position;
  /** Game rating 0-100. */
  rating: number;
  /** Confidence in the rating data 0-100. */
  confidence: number;
  /** Gold price derived from rating. */
  price: number;
}

/** A hero available for assignment. */
export interface Hero {
  id: string;
  name: string;
  /** Positions this hero can be played in. */
  positions: Position[];
  /** Meta strength 0-100 (how strong the hero is in the current patch). */
  meta: number;
  /** Composition attributes 0-100. */
  composition: {
    teamfight: number;
    initiation: number;
    disable: number;
    scaling: number;
    objective: number;
    waveClear: number;
    save: number;
  };
}

/** Comfort score between a player and a hero. */
export interface ComfortEntry {
  playerId: string;
  heroId: string;
  /** Comfort 0-100. */
  comfort: number;
}

/** A matchup advantage between two heroes. */
export interface MatchupEntry {
  heroId: string;
  /** The hero this hero counters. */
  counters: string;
  /** Advantage value 0-100. */
  advantage: number;
}

/** A single roster slot assignment. */
export interface RosterSlot {
  position: Position;
  playerId: string | null;
}

/** Hero assignment for a player. */
export interface HeroAssignment {
  playerId: string;
  heroId: string;
}

/** A generated opponent roster. */
export interface OpponentRoster {
  slots: RosterSlot[];
  heroAssignments: HeroAssignment[];
  totalPrice: number;
  difficulty: Difficulty;
}

/** Score breakdown for a team. */
export interface ScoreBreakdown {
  playerRating: number;
  comfort: number;
  roleFit: number;
  composition: number;
  counter: number;
  synergy: number;
}

/** A single match event in the simulation. */
export interface MatchEvent {
  minute: number;
  type: "kill" | "objective" | "teamfight" | "event";
  description: string;
  team: "user" | "opponent";
}

/** The result of a simulated match. */
export interface MatchResult {
  victory: boolean;
  userTeamScore: number;
  opponentTeamScore: number;
  winProbability: number;
  userBreakdown: ScoreBreakdown;
  opponentBreakdown: ScoreBreakdown;
  strengths: string[];
  weaknesses: string[];
  events: MatchEvent[];
  simulatedAt: number;
  durationMs: number;
}

/** The full state of a single match. */
export interface MatchState {
  matchId: string;
  seed: string;
  phase: GamePhase;
  difficulty: Difficulty;
  budget: number;
  userRoster: RosterSlot[];
  opponentRoster: OpponentRoster | null;
  heroAssignments: HeroAssignment[];
  result: MatchResult | null;
  /** Whether the battle simulation is currently animating. */
  simulating: boolean;
  /** The current minute revealed during the animated simulation. */
  simulationMinute: number;
  createdAt: number;
  updatedAt: number;
}

/** Validation error describing why a roster is invalid. */
export interface RosterError {
  code: string;
  message: string;
  position?: Position;
  playerId?: string;
}
