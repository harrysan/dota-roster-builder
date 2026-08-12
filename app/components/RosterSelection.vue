<script setup lang="ts">
import { computed, ref } from "vue";
import { useMatchStore } from "~/stores/match";
import { POSITION_LABELS, POSITION_SHORT, formatGold } from "~/utils/format";
import { getPlayer, playersByPosition } from "~/../game/data/players";
import {
    canSelectPlayer,
    getGoldRemaining,
    getRosterPrice,
    POSITIONS,
} from "~/../game/engine/roster";
import type { Position, ProPlayer } from "~/../game/types/domain";

const store = useMatchStore();

/** The position whose picker modal is currently open. */
const activePosition = ref<Position | null>(null);

/** Total gold spent on the current roster. */
const totalSpent = computed(() => getRosterPrice(store.userRoster));

/** Gold remaining in the budget. */
const goldRemaining = computed(() =>
    getGoldRemaining(store.budget, store.userRoster)
);

/** Whether the roster is fully filled. */
const isComplete = computed(() => store.isRosterComplete);

/** Whether the roster is valid (all positions filled, within budget). */
const canConfirm = computed(() => isComplete.value && goldRemaining.value >= 0);

/** Icon for a Dota position (role). */
function positionIcon(position: Position): string {
    switch (position) {
        case 1:
            return "⚔️"; // Carry
        case 2:
            return "🔮"; // Mid
        case 3:
            return "🛡️"; // Offlane
        case 4:
            return "🪄"; // Support
        case 5:
            return "🛟"; // Hard support
    }
}

/** Get the player for a given position slot. */
function playerForPosition(position: Position): ProPlayer | undefined {
    const slot = store.userRoster.find((s) => s.position === position);
    if (!slot || !slot.playerId) {
        return undefined;
    }
    return getPlayer(slot.playerId);
}

/** Get the list of selectable players for a position. */
function candidatesForPosition(position: Position): ProPlayer[] {
    return playersByPosition(position);
}

/** Check whether a player can be selected for a position. */
function canPick(position: Position, player: ProPlayer): boolean {
    return (
        canSelectPlayer(store.userRoster, position, player.id, store.budget) === null
    );
}

/** Reason a player cannot be selected (for disabled tooltips). */
function pickReason(position: Position, player: ProPlayer): string | null {
    return canSelectPlayer(store.userRoster, position, player.id, store.budget);
}

/** Select a player for a position and close the modal. */
function onPick(position: Position, player: ProPlayer) {
    store.selectPlayer(position, player.id);
    activePosition.value = null;
}

/** Clear a position and close the modal. */
function onClear(position: Position) {
    store.clearPosition(position);
    activePosition.value = null;
}

/** Open the picker modal for a position. */
function openPicker(position: Position) {
    activePosition.value = position;
}

/** Close the picker modal. */
function closePicker() {
    activePosition.value = null;
}

/** Confirm the roster and move to the confirmation phase. */
function onConfirm() {
    if (canConfirm.value) {
        store.confirmRoster();
    }
}
</script>

<template>
    <section class="roster-selection">
        <div class="screen-head">
            <div>
                <h2 class="screen-title">Build Your Roster</h2>
                <p class="screen-sub">
                    Pick 5 players (Pos 1-5) within your gold budget.
                </p>
            </div>
            <div class="budget-box" :class="{ over: goldRemaining < 0 }">
                <span class="budget-label">Gold</span>
                <span class="budget-value">
                    {{ formatGold(goldRemaining) }}
                    <small>/ {{ formatGold(store.budget) }}</small>
                </span>
            </div>
        </div>

        <div class="slots">
            <div v-for="position in POSITIONS" :key="position" class="slot" :class="{
                filled: playerForPosition(position),
            }">
                <div class="slot-header">
                    <div class="slot-pos">
                        <span class="pos-badge">{{ position }}</span>
                        <div>
                            <div class="pos-name">{{ POSITION_LABELS[position] }}</div>
                            <div class="pos-short">{{ POSITION_SHORT[position] }}</div>
                        </div>
                    </div>
                    <button type="button" class="slot-toggle" @click="openPicker(position)">
                        Pick
                    </button>
                </div>

                <!-- Selected player summary -->
                <div v-if="playerForPosition(position)" class="slot-player">
                    <div class="player-main">
                        <span class="player-nick">
                            <span class="player-icon">{{ positionIcon(position) }}</span>
                            {{ playerForPosition(position)!.nickname }}
                        </span>
                        <span class="player-team">{{ playerForPosition(position)!.team }}</span>
                    </div>
                    <div class="player-meta">
                        <span class="rating">{{ playerForPosition(position)!.rating }}</span>
                        <span class="price">{{ formatGold(playerForPosition(position)!.price) }}g</span>
                        <button type="button" class="clear-btn" title="Remove player" @click="onClear(position)">
                            ✕
                        </button>
                    </div>
                </div>
                <div v-else class="slot-empty">
                    No player selected
                </div>
            </div>
        </div>

        <div class="actions">
            <button type="button" class="btn btn-primary" :disabled="!canConfirm" @click="onConfirm">
                Confirm Roster
            </button>
            <p v-if="!isComplete" class="hint">
                Fill all 5 positions to continue.
            </p>
            <p v-else-if="goldRemaining < 0" class="hint error">
                Over budget by {{ formatGold(-goldRemaining) }} gold.
            </p>
        </div>

        <!-- Card-style picker modal -->
        <Teleport to="body">
            <div v-if="activePosition" class="modal-overlay" @click.self="closePicker">
                <div class="modal" role="dialog" aria-modal="true"
                    :aria-label="`Pick player for position ${activePosition}`">
                    <div class="modal-head">
                        <div>
                            <h3 class="modal-title">
                                Pick {{ POSITION_LABELS[activePosition] }}
                            </h3>
                            <p class="modal-sub">
                                Position {{ activePosition }} · {{ POSITION_SHORT[activePosition] }}
                            </p>
                        </div>
                        <button type="button" class="modal-close" aria-label="Close" @click="closePicker">
                            ✕
                        </button>
                    </div>

                    <div class="card-grid">
                        <button v-for="player in candidatesForPosition(activePosition)" :key="player.id" type="button"
                            class="player-card" :class="{
                                selected: playerForPosition(activePosition)?.id === player.id,
                                disabled: !canPick(activePosition, player),
                            }" :disabled="!canPick(activePosition, player)"
                            :title="pickReason(activePosition, player) || ''" @click="onPick(activePosition, player)">
                            <div class="card-top">
                                <span class="card-rating">{{ player.rating }}</span>
                                <span class="card-price">{{ formatGold(player.price) }}g</span>
                            </div>
                            <div class="card-body">
                                <span class="card-nick">
                                    <span class="card-icon">{{ positionIcon(player.primaryPosition) }}</span>
                                    {{ player.nickname }}
                                </span>
                                <span class="card-team">{{ player.team }}</span>
                            </div>
                            <div class="card-foot">
                                <span class="card-pos">{{ player.primaryPosition }}</span>
                                <span v-if="player.secondaryPosition" class="card-pos secondary">
                                    {{ player.secondaryPosition }}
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
.roster-selection {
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

.budget-box {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 10px;
    padding: 0.6rem 1rem;
    text-align: right;
    min-width: 130px;
}

.budget-box.over {
    border-color: var(--dota-red);
}

.budget-label {
    display: block;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
}

.budget-value {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--dota-gold);
}

.budget-value small {
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--dota-muted);
}

.slots {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1rem;
}

.slot {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 0.9rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.slot.filled {
    border-color: rgba(63, 185, 80, 0.4);
}

.slot-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
}

.slot-pos {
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

.pos-name {
    font-weight: 600;
    font-size: 0.9rem;
}

.pos-short {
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

.slot-player {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem;
    background: rgba(63, 185, 80, 0.08);
    border-radius: 8px;
}

.player-main {
    display: flex;
    flex-direction: column;
}

.player-nick {
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.player-icon {
    font-size: 1rem;
    line-height: 1;
}

.player-team {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.player-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.rating {
    background: var(--dota-bg);
    border: 1px solid var(--dota-border);
    border-radius: 6px;
    padding: 0.15rem 0.45rem;
    font-size: 0.8rem;
    font-weight: 600;
}

.price {
    color: var(--dota-gold);
    font-weight: 600;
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

.slot-empty {
    color: var(--dota-muted);
    font-size: 0.85rem;
    padding: 0.5rem;
    border: 1px dashed var(--dota-border);
    border-radius: 8px;
    text-align: center;
}

.actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
}

.btn {
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    padding: 0.6rem 1.4rem;
    font-size: 0.9rem;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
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

.btn-ghost {
    background: transparent;
    color: var(--dota-muted);
}

.btn-ghost:hover {
    color: var(--dota-text);
    border-color: var(--dota-gold);
}

.hint {
    margin: 0;
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.hint.error {
    color: var(--dota-red);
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

.player-card {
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

.player-card:hover:not(.disabled) {
    border-color: var(--dota-gold);
    background: rgba(212, 175, 55, 0.06);
    transform: translateY(-2px);
}

.player-card.selected {
    border-color: var(--dota-green);
    background: rgba(63, 185, 80, 0.08);
}

.player-card.disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.card-rating {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 6px;
    padding: 0.15rem 0.45rem;
    font-size: 0.85rem;
    font-weight: 700;
}

.card-price {
    color: var(--dota-gold);
    font-weight: 700;
    font-size: 0.85rem;
}

.card-body {
    display: flex;
    flex-direction: column;
}

.card-nick {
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

.card-team {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.card-foot {
    display: flex;
    gap: 0.3rem;
    margin-top: auto;
}

.card-pos {
    font-size: 0.7rem;
    font-weight: 600;
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 5px;
    padding: 0.1rem 0.4rem;
}

.card-pos.secondary {
    color: var(--dota-muted);
}

.modal-foot {
    display: flex;
    justify-content: flex-end;
    padding: 0.9rem 1.3rem;
    border-top: 1px solid var(--dota-border);
}
</style>
