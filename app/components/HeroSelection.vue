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

/** The player whose hero picker modal is currently open. */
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

/** Icon for a hero based on its strongest composition attribute. */
function heroIcon(hero: Hero): string {
    const c = hero.composition;
    const strongest = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0];
    switch (strongest) {
        case "teamfight":
            return "⚔️";
        case "initiation":
            return "🚀";
        case "disable":
            return "⛓️";
        case "scaling":
            return "📈";
        case "objective":
            return "🏰";
        case "waveClear":
            return "🌊";
        case "save":
            return "🛡️";
        default:
            return "🦸";
    }
}

/** Assign a hero to a player and close the modal. */
function onPickHero(playerId: string, heroId: string) {
    store.assignHero(playerId, heroId);
    activePlayerId.value = null;
}

/** Clear a hero assignment. */
function onClearHero(playerId: string) {
    store.clearHero(playerId);
    activePlayerId.value = null;
}

/** Open the hero picker modal for a player. */
function openPicker(playerId: string) {
    activePlayerId.value = playerId;
}

/** Close the hero picker modal. */
function closePicker() {
    activePlayerId.value = null;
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
                    <button type="button" class="slot-toggle" @click="openPicker(slot.playerId!)">
                        Pick Hero
                    </button>
                </div>

                <!-- Assigned hero summary -->
                <div v-if="heroForPlayer(slot.playerId!)" class="hero-assigned">
                    <div class="hero-main">
                        <span class="hero-name">
                            <span class="hero-icon">{{ heroIcon(heroForPlayer(slot.playerId!)!) }}</span>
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

        <!-- Card-style hero picker modal -->
        <Teleport to="body">
            <div v-if="activePlayerId" class="modal-overlay" @click.self="closePicker">
                <div class="modal" role="dialog" aria-modal="true"
                    :aria-label="`Pick hero for ${playerForSlot(activePlayerId)?.nickname ?? 'player'}`">
                    <div class="modal-head">
                        <div>
                            <h3 class="modal-title">
                                Pick Hero for {{ playerForSlot(activePlayerId)?.nickname }}
                            </h3>
                            <p class="modal-sub">
                                {{ playerForSlot(activePlayerId)?.team }} · Position
                                {{ positionForPlayer(activePlayerId) }}
                            </p>
                        </div>
                        <button type="button" class="modal-close" aria-label="Close" @click="closePicker">
                            ✕
                        </button>
                    </div>

                    <div class="card-grid">
                        <button v-for="hero in heroCandidates(activePlayerId)" :key="hero.id" type="button"
                            class="hero-card" :class="{
                                selected: heroForPlayer(activePlayerId)?.id === hero.id,
                            }" @click="onPickHero(activePlayerId, hero.id)">
                            <div class="card-top">
                                <span class="card-meta">Meta {{ hero.meta }}</span>
                            </div>
                            <div class="card-body">
                                <span class="card-name">
                                    <span class="card-icon">{{ heroIcon(hero) }}</span>
                                    {{ hero.name }}
                                </span>
                            </div>
                            <div class="card-stats">
                                <span class="stat">
                                    Comfort
                                    <strong>{{ comfort(activePlayerId, hero.id) }}</strong>
                                </span>
                                <span class="stat">
                                    Matchup
                                    <strong>{{ matchupAdvantage(hero.id) }}</strong>
                                </span>
                            </div>
                        </button>
                    </div>

                    <div class="modal-foot">
                        <button type="button" class="btn btn-ghost" @click="closePicker">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </Teleport>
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
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-weight: 600;
}

.hero-icon {
    font-size: 1rem;
    line-height: 1;
}

.hero-meta {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.hero-stats {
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

/* Modal */
.modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
}

.modal {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 16px;
    width: min(760px, 100%);
    max-height: 85vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.1rem 1.3rem;
    border-bottom: 1px solid var(--dota-border);
}

.modal-title {
    margin: 0;
    font-size: 1.15rem;
    color: var(--dota-text);
}

.modal-sub {
    margin: 0.2rem 0 0;
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.modal-close {
    background: transparent;
    border: none;
    color: var(--dota-muted);
    font-size: 1.1rem;
    cursor: pointer;
    padding: 0.2rem;
}

.modal-close:hover {
    color: var(--dota-red);
}

.card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 0.75rem;
    padding: 1.3rem;
    overflow-y: auto;
}

.hero-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: var(--dota-bg);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 0.8rem;
    color: var(--dota-text);
    text-align: left;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s, transform 0.1s;
}

.hero-card:hover {
    border-color: var(--dota-gold);
    background: rgba(212, 175, 55, 0.06);
    transform: translateY(-2px);
}

.hero-card.selected {
    border-color: var(--dota-green);
    background: rgba(63, 185, 80, 0.08);
}

.card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.card-meta {
    font-size: 0.72rem;
    color: var(--dota-muted);
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 6px;
    padding: 0.15rem 0.45rem;
}

.card-body {
    display: flex;
    flex-direction: column;
}

.card-name {
    font-weight: 700;
    font-size: 0.95rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.card-icon {
    font-size: 1.1rem;
    line-height: 1;
}

.card-stats {
    display: flex;
    gap: 0.75rem;
    margin-top: auto;
}

.modal-foot {
    display: flex;
    justify-content: flex-end;
    padding: 0.9rem 1.3rem;
    border-top: 1px solid var(--dota-border);
}
</style>
