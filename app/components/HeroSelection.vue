<script setup lang="ts">
import { computed, ref } from "vue";
import { useMatchStore } from "~/stores/match";
import { POSITION_SHORT, formatGold } from "~/utils/format";
import { getPlayer } from "~/../game/data/players";
import { getHero, heroesByPosition } from "~/../game/data/heroes";
import { getComfort } from "~/../game/data/comfort";
import { getMatchupAdvantage } from "~/../game/data/matchups";
import { POSITIONS } from "~/../game/engine/roster";
import type { Position, ProPlayer, Hero } from "~/../game/types/domain";

const store = useMatchStore();

/** The currently expanded player for hero picking. */
const activePlayerId = ref<string | null>(null);

/** The user's roster players (filled slots only). */
const userSlots = computed(() =>
  store.userRoster
    .filter((slot) => slot.playerId !== null)
    .map((slot) => ({ ...slot, playerId: slot.playerId as string }))
);

/** Whether all players have a hero assigned. */
const isComplete = computed(() => store.isHeroSelectionComplete);

/** Get the player for a roster slot. */
function playerForSlot(playerId: string): ProPlayer | undefined {
    return getPlayer(playerId);
}

/** Get the currently assigned hero for a player. */
function heroForPlayer(playerId: string): Hero | undefined {
    const assignment = store.heroAssignments.find(
        (a) => a.playerId === playerId
    );
    if (!assignment) {
        return undefined;
    }
    return getHero(assignment.heroId);
}

/** Get the position of a player in the roster. */
function positionForPlayer(playerId: string): Position | undefined {
    const slot = store.userRoster.find((s) => s.playerId === playerId);
    return slot?.position;
}

/** Candidate heroes for a player (those supporting their roster position). */
function heroCandidates(playerId: string): Hero[] {
    const position = positionForPlayer(playerId);
    if (!position) {
        return [];
    }
    return heroesByPosition(position);
}

/** Comfort of a player with a hero. */
function comfort(playerId: string, heroId: string): number {
    return getComfort(playerId, heroId);
}

/** Average matchup advantage of a hero against all opponent heroes. */
function matchupAdvantage(heroId: string): number {
    const oppHeroes = store.opponentRoster?.heroAssignments ?? [];
    if (oppHeroes.length === 0) {
        return 0;
    }
    let total = 0;
    for (const opp of oppHeroes) {
        total += getMatchupAdvantage(heroId, opp.heroId);
    }
    return Math.round(total / oppHeroes.length);
}

/** Assign a hero to a player and close the picker. */
function onPickHero(playerId: string, heroId: string) {
    store.assignHero(playerId, heroId);
    activePlayerId.value = null;
}

/** Clear a hero assignment. */
function onClearHero(playerId: string) {
    store.clearHero(playerId);
    activePlayerId.value = null;
}

/** Toggle the hero picker for a player. */
function togglePicker(playerId: string) {
    activePlayerId.value =
        activePlayerId.value === playerId ? null : playerId;
}

/** Go back to regenerate the opponent. */
function onBack() {
    store.goToPhase("confirm");
}

/** Run the simulation. */
function onSimulate() {
    if (isComplete.value) {
        store.runSimulation();
    }
}
</script>

<template>
    <section class="hero-selection">
        <div class="screen-head">
            <div>
                <h2 class="screen-title">Pick Your Heroes</h2>
                <p class="screen-sub">
                    Assign a hero to each player. Comfort and matchup analysis shown.
                </p>
            </div>
            <div class="progress-box">
                <span class="progress-label">Heroes Assigned</span>
                <span class="progress-value">
                    {{ store.heroAssignments.length }} / {{ userSlots.length }}
                </span>
            </div>
        </div>

        <!-- Opponent preview -->
        <div v-if="store.opponentRoster" class="opponent-panel">
            <h3 class="panel-title">Opponent Roster</h3>
            <div class="opponent-list">
                <div v-for="slot in store.opponentRoster.slots" :key="slot.position" class="opponent-item">
                    <span class="opp-pos">{{ slot.position }}</span>
                    <span class="opp-player">
                        {{ playerForSlot(slot.playerId!)?.nickname ?? "—" }}
                    </span>
                    <span class="opp-hero">
                        {{ heroForPlayer(slot.playerId!)?.name ?? "—" }}
                    </span>
                </div>
            </div>
        </div>

        <!-- User hero assignment -->
        <div class="hero-slots">
            <div v-for="slot in userSlots" :key="slot.playerId" class="hero-slot" :class="{
                assigned: heroForPlayer(slot.playerId!),
                open: activePlayerId === slot.playerId,
            }">
                <div class="hero-slot-header">
                    <div class="hero-player">
                        <span class="pos-badge">{{ positionForPlayer(slot.playerId!) }}</span>
                        <div>
                            <div class="player-nick">
                                {{ playerForSlot(slot.playerId!)?.nickname }}
                            </div>
                            <div class="player-team">
                                {{ playerForSlot(slot.playerId!)?.team }}
                            </div>
                        </div>
                    </div>
                    <button type="button" class="slot-toggle" @click="togglePicker(slot.playerId!)">
                        {{ activePlayerId === slot.playerId ? "Close" : "Pick Hero" }}
                    </button>
                </div>

                <!-- Assigned hero summary -->
                <div v-if="heroForPlayer(slot.playerId!)" class="hero-assigned">
                    <div class="hero-main">
                        <span class="hero-name">
                            {{ heroForPlayer(slot.playerId!)!.name }}
                        </span>
                        <span class="hero-meta">
                            Meta {{ heroForPlayer(slot.playerId!)!.meta }}
                        </span>
                    </div>
                    <div class="hero-stats">
                        <span class="stat">
                            Comfort
                            <strong>{{ comfort(slot.playerId!, heroForPlayer(slot.playerId!)!.id) }}</strong>
                        </span>
                        <span class="stat">
                            Matchup
                            <strong>{{ matchupAdvantage(heroForPlayer(slot.playerId!)!.id) }}</strong>
                        </span>
                        <button type="button" class="clear-btn" title="Clear hero" @click="onClearHero(slot.playerId!)">
                            ✕
                        </button>
                    </div>
                </div>
                <div v-else class="hero-empty">
                    No hero assigned
                </div>

                <!-- Hero picker -->
                <div v-if="activePlayerId === slot.playerId" class="hero-picker">
                    <div class="hero-picker-list">
                        <button v-for="hero in heroCandidates(slot.playerId!)" :key="hero.id" type="button"
                            class="hero-picker-item" :class="{
                                selected: heroForPlayer(slot.playerId!)?.id === hero.id,
                            }" @click="onPickHero(slot.playerId!, hero.id)">
                            <div class="hero-picker-main">
                                <span class="hero-picker-name">{{ hero.name }}</span>
                                <span class="hero-picker-meta">Meta {{ hero.meta }}</span>
                            </div>
                            <div class="hero-picker-stats">
                                <span class="stat">
                                    Comfort
                                    <strong>{{ comfort(slot.playerId!, hero.id) }}</strong>
                                </span>
                                <span class="stat">
                                    Matchup
                                    <strong>{{ matchupAdvantage(hero.id) }}</strong>
                                </span>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <div class="actions">
            <button type="button" class="btn btn-ghost" @click="onBack">
                ← Regenerate Opponent
            </button>
            <button type="button" class="btn btn-primary" :disabled="!isComplete" @click="onSimulate">
                Run Simulation →
            </button>
        </div>
        <p v-if="!isComplete" class="hint">
            Assign a hero to every player to continue.
        </p>
    </section>
</template>

<style scoped>
.hero-selection {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.screen-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.screen-title {
    margin: 0;
    font-size: 1.4rem;
    color: var(--dota-text);
}

.screen-sub {
    margin: 0.25rem 0 0;
    color: var(--dota-muted);
    font-size: 0.9rem;
}

.progress-box {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 10px;
    padding: 0.6rem 1rem;
    text-align: right;
    min-width: 130px;
}

.progress-label {
    display: block;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
}

.progress-value {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--dota-gold);
}

.opponent-panel {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 0.9rem 1rem;
}

.panel-title {
    margin: 0 0 0.6rem;
    font-size: 0.85rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
}

.opponent-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 0.5rem;
}

.opponent-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: var(--dota-bg);
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    padding: 0.4rem 0.6rem;
    font-size: 0.8rem;
}

.opp-pos {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 5px;
    background: var(--dota-red);
    color: #fff;
    font-weight: 700;
    font-size: 0.75rem;
    flex-shrink: 0;
}

.opp-player {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.opp-hero {
    color: var(--dota-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.hero-slots {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 1rem;
}

.hero-slot {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.hero-slot.assigned {
    border-color: rgba(63, 185, 80, 0.4);
}

.hero-slot.open {
    border-color: var(--dota-gold);
}

.hero-slot-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
}

.hero-player {
    display: flex;
    align-items: center;
    gap: 0.6rem;
}

.pos-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: 8px;
    background: var(--dota-gold);
    color: #1a1405;
    font-weight: 700;
    font-size: 1rem;
}

.player-nick {
    font-weight: 600;
    font-size: 0.9rem;
}

.player-team {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.slot-toggle {
    background: transparent;
    border: 1px solid var(--dota-border);
    border-radius: 6px;
    color: var(--dota-text);
    padding: 0.3rem 0.7rem;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background 0.15s;
}

.slot-toggle:hover {
    background: rgba(255, 255, 255, 0.05);
}

.hero-assigned {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem;
    background: rgba(63, 185, 80, 0.08);
    border-radius: 8px;
}

.hero-main {
    display: flex;
    flex-direction: column;
}

.hero-name {
    font-weight: 600;
}

.hero-meta {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.hero-stats,
.hero-picker-stats {
    display: flex;
    align-items: center;
    gap: 0.6rem;
}

.stat {
    display: flex;
    flex-direction: column;
    font-size: 0.7rem;
    color: var(--dota-muted);
}

.stat strong {
    color: var(--dota-text);
    font-size: 0.85rem;
}

.clear-btn {
    background: transparent;
    border: none;
    color: var(--dota-muted);
    cursor: pointer;
    font-size: 0.9rem;
    padding: 0.2rem;
}

.clear-btn:hover {
    color: var(--dota-red);
}

.hero-empty {
    color: var(--dota-muted);
    font-size: 0.85rem;
    padding: 0.5rem;
    border: 1px dashed var(--dota-border);
    border-radius: 8px;
    text-align: center;
}

.hero-picker {
    border-top: 1px solid var(--dota-border);
    padding-top: 0.75rem;
}

.hero-picker-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 300px;
    overflow-y: auto;
}

.hero-picker-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    background: var(--dota-bg);
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    padding: 0.5rem 0.7rem;
    color: var(--dota-text);
    cursor: pointer;
    text-align: left;
    transition: border-color 0.15s, background 0.15s;
}

.hero-picker-item:hover {
    border-color: var(--dota-gold);
    background: rgba(212, 175, 55, 0.06);
}

.hero-picker-item.selected {
    border-color: var(--dota-green);
    background: rgba(63, 185, 80, 0.08);
}

.hero-picker-main {
    display: flex;
    flex-direction: column;
}

.hero-picker-name {
    font-weight: 600;
    font-size: 0.85rem;
}

.hero-picker-meta {
    font-size: 0.7rem;
    color: var(--dota-muted);
}

.actions {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.btn {
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    padding: 0.6rem 1.4rem;
    font-size: 0.9rem;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
}

.btn-ghost {
    background: transparent;
    color: var(--dota-muted);
}

.btn-ghost:hover {
    background: rgba(255, 255, 255, 0.05);
    color: var(--dota-text);
}

.btn-primary {
    background: var(--dota-gold);
    color: #1a1405;
    font-weight: 700;
    border-color: var(--dota-gold);
}

.btn-primary:hover:not(:disabled) {
    filter: brightness(1.1);
}

.btn-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.hint {
    margin: 0;
    font-size: 0.8rem;
    color: var(--dota-muted);
}
</style>
