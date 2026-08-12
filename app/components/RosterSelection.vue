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

/** The currently expanded position for the picker panel. */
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

/** Select a player for a position and close the picker. */
function onPick(position: Position, player: ProPlayer) {
    store.selectPlayer(position, player.id);
    activePosition.value = null;
}

/** Clear a position and close the picker. */
function onClear(position: Position) {
    store.clearPosition(position);
    activePosition.value = null;
}

/** Toggle the picker panel for a position. */
function togglePicker(position: Position) {
    activePosition.value =
        activePosition.value === position ? null : position;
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
                open: activePosition === position,
            }">
                <div class="slot-header">
                    <div class="slot-pos">
                        <span class="pos-badge">{{ position }}</span>
                        <div>
                            <div class="pos-name">{{ POSITION_LABELS[position] }}</div>
                            <div class="pos-short">{{ POSITION_SHORT[position] }}</div>
                        </div>
                    </div>
                    <button type="button" class="slot-toggle" @click="togglePicker(position)">
                        {{ activePosition === position ? "Close" : "Pick" }}
                    </button>
                </div>

                <!-- Selected player summary -->
                <div v-if="playerForPosition(position)" class="slot-player">
                    <div class="player-main">
                        <span class="player-nick">{{ playerForPosition(position)!.nickname }}</span>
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

                <!-- Picker panel -->
                <div v-if="activePosition === position" class="picker">
                    <div class="picker-list">
                        <button v-for="player in candidatesForPosition(position)" :key="player.id" type="button"
                            class="picker-item" :class="{
                                selected: playerForPosition(position)?.id === player.id,
                                disabled: !canPick(position, player),
                            }" :disabled="!canPick(position, player)" :title="pickReason(position, player) || ''"
                            @click="onPick(position, player)">
                            <div class="picker-main">
                                <span class="picker-nick">{{ player.nickname }}</span>
                                <span class="picker-team">{{ player.team }}</span>
                            </div>
                            <div class="picker-meta">
                                <span class="rating">{{ player.rating }}</span>
                                <span class="price">{{ formatGold(player.price) }}g</span>
                            </div>
                        </button>
                    </div>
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

.slot.open {
    border-color: var(--dota-gold);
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

.picker {
    border-top: 1px solid var(--dota-border);
    padding-top: 0.75rem;
}

.picker-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 260px;
    overflow-y: auto;
}

.picker-item {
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

.picker-item:hover:not(.disabled) {
    border-color: var(--dota-gold);
    background: rgba(212, 175, 55, 0.06);
}

.picker-item.selected {
    border-color: var(--dota-green);
    background: rgba(63, 185, 80, 0.08);
}

.picker-item.disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.picker-main {
    display: flex;
    flex-direction: column;
}

.picker-nick {
    font-weight: 600;
    font-size: 0.85rem;
}

.picker-team {
    font-size: 0.7rem;
    color: var(--dota-muted);
}

.picker-meta {
    display: flex;
    align-items: center;
    gap: 0.4rem;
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

.hint {
    margin: 0;
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.hint.error {
    color: var(--dota-red);
}
</style>
