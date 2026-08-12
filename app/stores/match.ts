import { defineStore } from "pinia";
import type {
  Difficulty,
  GamePhase,
  HeroAssignment,
  MatchResult,
  MatchState,
  OpponentRoster,
  Position,
  RosterSlot,
} from "~/../game/types/domain";
import { createEmptyRoster, DEFAULT_BUDGET } from "~/../game/engine/roster";
import { generateOpponent } from "~/../game/engine/opponent";
import { simulateMatch } from "~/../game/engine/scoring";

/** Storage key for persisting the match state. */
const STORAGE_KEY = "dota-roster-builder:match";

/** Generate a new match id. */
function generateMatchId(): string {
  return `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Generate a random seed string. */
function generateSeed(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Create a fresh, empty match state. */
function createInitialState(): MatchState {
  const now = Date.now();
  return {
    matchId: generateMatchId(),
    seed: generateSeed(),
    phase: "roster",
    difficulty: "normal",
    budget: DEFAULT_BUDGET,
    userRoster: createEmptyRoster(),
    opponentRoster: null,
    heroAssignments: [],
    result: null,
    simulating: false,
    simulationMinute: 0,
    createdAt: now,
    updatedAt: now,
  };
}

/** Phases that the UI can render. Anything else is normalized to "roster". */
const PLAYABLE_PHASES: GamePhase[] = [
  "roster",
  "confirm",
  "hero",
  "simulation",
  "result",
];

/** Load a persisted state, falling back to a fresh state. */
function loadState(): MatchState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as MatchState;
    // Basic validation of the persisted shape.
    if (
      !parsed ||
      typeof parsed.matchId !== "string" ||
      !Array.isArray(parsed.userRoster)
    ) {
      return createInitialState();
    }
    // Normalize a stale/invalid phase (e.g. "setup" from an old session)
    // to a playable phase so the UI never gets stuck.
    if (!PLAYABLE_PHASES.includes(parsed.phase)) {
      parsed.phase = "roster";
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export const useMatchStore = defineStore("match", {
  state: (): MatchState => loadState(),

  getters: {
    /** Whether the roster is fully filled. */
    isRosterComplete(state): boolean {
      return state.userRoster.every((slot) => slot.playerId !== null);
    },
    /** Whether all heroes have been assigned. */
    isHeroSelectionComplete(state): boolean {
      return (
        state.userRoster.filter((slot) => slot.playerId !== null).length > 0 &&
        state.heroAssignments.length ===
          state.userRoster.filter((slot) => slot.playerId !== null).length
      );
    },
  },

  actions: {
    /** Persist the current state to localStorage. */
    persist() {
      if (typeof window === "undefined") {
        return;
      }
      this.updatedAt = Date.now();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.$state));
    },

    /** Reset the whole match to a fresh state. */
    resetMatch() {
      const fresh = createInitialState();
      this.$patch(fresh);
      this.persist();
    },

    /** Set the difficulty for the match. */
    setDifficulty(difficulty: Difficulty) {
      this.difficulty = difficulty;
      this.persist();
    },

    /** Select a player for a position, replacing any existing selection. */
    selectPlayer(position: Position, playerId: string) {
      const slot = this.userRoster.find((s) => s.position === position);
      if (!slot) {
        return;
      }
      // Remove the player from any other slot (no duplicates).
      for (const other of this.userRoster) {
        if (other.position !== position && other.playerId === playerId) {
          other.playerId = null;
        }
      }
      slot.playerId = playerId;
      // Clear any hero assignment tied to this slot's previous player.
      this.heroAssignments = this.heroAssignments.filter(
        (a) => a.playerId !== playerId
      );
      this.persist();
    },

    /** Clear the player from a position. */
    clearPosition(position: Position) {
      const slot = this.userRoster.find((s) => s.position === position);
      if (!slot || !slot.playerId) {
        return;
      }
      const playerId = slot.playerId;
      slot.playerId = null;
      this.heroAssignments = this.heroAssignments.filter(
        (a) => a.playerId !== playerId
      );
      this.persist();
    },

    /** Move to the confirmation phase (roster is complete). */
    confirmRoster() {
      this.phase = "confirm";
      this.persist();
    },

    /** Generate the opponent roster for the current seed/difficulty. */
    generateOpponent() {
      const userPlayerIds = this.userRoster
        .filter((slot) => slot.playerId !== null)
        .map((slot) => slot.playerId as string);
      const opponent: OpponentRoster = generateOpponent(
        this.seed,
        userPlayerIds,
        this.difficulty,
        this.budget
      );
      this.opponentRoster = opponent;
      this.phase = "hero";
      this.persist();
    },

    /** Assign a hero to a player. */
    assignHero(playerId: string, heroId: string) {
      const existing = this.heroAssignments.find(
        (a) => a.playerId === playerId
      );
      if (existing) {
        existing.heroId = heroId;
      } else {
        this.heroAssignments.push({ playerId, heroId } as HeroAssignment);
      }
      this.persist();
    },

    /** Clear the hero assignment for a player. */
    clearHero(playerId: string) {
      this.heroAssignments = this.heroAssignments.filter(
        (a) => a.playerId !== playerId
      );
      this.persist();
    },

    /** Run the match simulation and start the animated battle phase. */
    runSimulation() {
      if (!this.opponentRoster) {
        return;
      }
      const result: MatchResult = simulateMatch(
        this.seed,
        this.userRoster,
        this.heroAssignments,
        this.opponentRoster
      );
      this.result = result;
      this.simulating = true;
      this.simulationMinute = 0;
      this.phase = "simulation";
      this.persist();
    },

    /** Advance the animated simulation to a given minute. */
    setSimulationMinute(minute: number) {
      this.simulationMinute = minute;
    },

    /** Finish the animated simulation and move to the result phase. */
    finishSimulation() {
      this.simulating = false;
      this.phase = "result";
      this.persist();
    },

    /** Go back to a previous phase. */
    goToPhase(phase: GamePhase) {
      this.phase = phase;
      this.persist();
    },
  },
});
