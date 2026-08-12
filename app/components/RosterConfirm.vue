<script setup lang="ts">
import { computed } from "vue";
import { useMatchStore } from "~/stores/match";
import { POSITION_LABELS, POSITION_SHORT, formatGold } from "~/utils/format";
import { getPlayer } from "~/../game/data/players";
import { getRosterPrice, POSITIONS } from "~/../game/engine/roster";
import type { Position, ProPlayer } from "~/../game/types/domain";

const store = useMatchStore();

const totalSpent = computed(() => getRosterPrice(store.userRoster));
const goldRemaining = computed(() => store.budget - totalSpent.value);

/** Get the player for a position slot. */
function playerForPosition(position: Position): ProPlayer | undefined {
    const slot = store.userRoster.find((s) => s.position === position);
    if (!slot || !slot.playerId) {
        return undefined;
    }
    return getPlayer(slot.playerId);
}

/** Go back to edit the roster. */
function onBack() {
    store.goToPhase("roster");
}

/** Generate the opponent and move to hero selection. */
function onGenerateOpponent() {
    store.generateOpponent();
}
</script>

<template>
    <section class="roster-confirm">
        <div class="screen-head">
            <div>
                <h2 class="screen-title">Confirm Your Roster</h2>
                <p class="screen-sub">
                    Review your lineup before facing the opponent.
                </p>
            </div>
            <div class="budget-box">
                <span class="budget-label">Total Spent</span>
                <span class="budget-value">
                    {{ formatGold(totalSpent) }}
                    <small>/ {{ formatGold(store.budget) }}</small>
                </span>
            </div>
        </div>

        <div class="roster-table">
            <div class="table-head">
                <span>Pos</span>
                <span>Player</span>
                <span>Team</span>
                <span>Rating</span>
                <span>Price</span>
            </div>
            <div v-for="position in POSITIONS" :key="position" class="table-row">
                <span class="pos-cell">
                    <span class="pos-badge">{{ position }}</span>
                    <span class="pos-label">{{ POSITION_SHORT[position] }}</span>
                </span>
                <span class="player-cell">
                    <span class="player-nick">
                        {{ playerForPosition(position)?.nickname ?? "—" }}
                    </span>
                    <span class="player-role">
                        {{ POSITION_LABELS[position] }}
                    </span>
                </span>
                <span class="team-cell">
                    {{ playerForPosition(position)?.team ?? "—" }}
                </span>
                <span class="rating-cell">
                    {{ playerForPosition(position)?.rating ?? "—" }}
                </span>
                <span class="price-cell">
                    {{ playerForPosition(position) ? formatGold(playerForPosition(position)!.price) + "g" : "—" }}
                </span>
            </div>
            <div class="table-foot">
                <span>Total</span>
                <span></span>
                <span></span>
                <span></span>
                <span class="price-cell total">
                    {{ formatGold(totalSpent) }}g
                </span>
            </div>
        </div>

        <div class="actions">
            <button type="button" class="btn btn-ghost" @click="onBack">
                ← Edit Roster
            </button>
            <button type="button" class="btn btn-primary" @click="onGenerateOpponent">
                Generate Opponent →
            </button>
        </div>
    </section>
</template>

<style scoped>
.roster-confirm {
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

.roster-table {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    overflow: hidden;
}

.table-head,
.table-row,
.table-foot {
    display: grid;
    grid-template-columns: 1.2fr 2fr 1.4fr 0.8fr 0.8fr;
    gap: 0.5rem;
    align-items: center;
    padding: 0.6rem 1rem;
}

.table-head {
    background: rgba(255, 255, 255, 0.03);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
    border-bottom: 1px solid var(--dota-border);
}

.table-row {
    border-bottom: 1px solid var(--dota-border);
}

.table-row:last-of-type {
    border-bottom: none;
}

.table-foot {
    border-top: 1px solid var(--dota-border);
    background: rgba(212, 175, 55, 0.05);
    font-weight: 700;
}

.pos-cell {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.pos-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 6px;
    background: var(--dota-gold);
    color: #1a1405;
    font-weight: 700;
    font-size: 0.85rem;
}

.pos-label {
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.player-cell {
    display: flex;
    flex-direction: column;
}

.player-nick {
    font-weight: 600;
}

.player-role {
    font-size: 0.72rem;
    color: var(--dota-muted);
}

.team-cell {
    font-size: 0.85rem;
    color: var(--dota-muted);
}

.rating-cell {
    font-weight: 600;
}

.price-cell {
    color: var(--dota-gold);
    font-weight: 600;
}

.price-cell.total {
    font-size: 1rem;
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

.btn-primary:hover {
    filter: brightness(1.1);
}

@media (max-width: 560px) {

    .table-head,
    .table-row,
    .table-foot {
        grid-template-columns: 1fr 1.6fr 0.8fr;
    }

    .team-cell {
        display: none;
    }
}
</style>
