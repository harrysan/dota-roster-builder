<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useMatchStore } from "~/stores/match";
import { formatPercent } from "~/utils/format";
import { getPlayer } from "~/../game/data/players";
import { getHero } from "~/../game/data/heroes";
import type { MatchEvent } from "~/../game/types/domain";

const store = useMatchStore();

/** The current game clock minute (0-45). */
const clock = ref(0);

/** The index of the most recently revealed event. */
const revealedIndex = ref(-1);

/** Whether the animation is currently running. */
const running = ref(true);

/** The match result to animate. */
const result = computed(() => store.result);

/** The events sorted by minute. */
const events = computed<MatchEvent[]>(() =>
    result.value ? [...result.value.events].sort((a, b) => a.minute - b.minute) : []
);

/** The last minute of the match. */
const END_MINUTE = 45;

/** Interval handle for the clock. */
let interval: ReturnType<typeof setInterval> | null = null;

/** Icon for an event type. */
function eventIcon(type: MatchEvent["type"]): string {
    switch (type) {
        case "kill":
            return "⚔️";
        case "objective":
            return "🏰";
        case "teamfight":
            return "💥";
        default:
            return "📜";
    }
}

/** Player nickname for an opponent slot. */
function playerName(playerId: string): string {
    return getPlayer(playerId)?.nickname ?? "—";
}

/** Hero name for an assignment. */
function heroName(heroId: string): string {
    return getHero(heroId)?.name ?? "—";
}

/** Start the minute-by-minute animation. */
function startAnimation() {
    if (!result.value) {
        return;
    }
    running.value = true;
    clock.value = 0;
    revealedIndex.value = -1;

    interval = setInterval(() => {
        // Advance the clock by one minute.
        clock.value += 1;

        // Reveal any events that occur at or before the current minute.
        while (
            revealedIndex.value + 1 < events.value.length &&
            events.value[revealedIndex.value + 1]!.minute <= clock.value
        ) {
            revealedIndex.value += 1;
        }

        if (clock.value >= END_MINUTE) {
            stopAnimation();
            // Small delay so the final events are visible before showing results.
            setTimeout(() => {
                store.finishSimulation();
            }, 900);
        }
    }, 220);
}

/** Stop the clock interval. */
function stopAnimation() {
    if (interval) {
        clearInterval(interval);
        interval = null;
    }
    running.value = false;
}

/** Skip straight to the result. */
function onSkip() {
    stopAnimation();
    store.finishSimulation();
}

onMounted(startAnimation);
onBeforeUnmount(stopAnimation);
</script>

<template>
    <section v-if="result" class="simulation-battle">
        <div class="battle-head">
            <div>
                <h2 class="battle-title">Battle in Progress</h2>
                <p class="battle-sub">
                    Simulating the match minute by minute…
                </p>
            </div>
            <button type="button" class="btn btn-ghost" @click="onSkip">
                Skip ⏭
            </button>
        </div>

        <!-- Game clock -->
        <div class="clock-panel">
            <div class="clock">
                <span class="clock-minute">{{ clock }}</span>
                <span class="clock-label">minute</span>
            </div>
            <div class="clock-track">
                <div class="clock-fill" :style="{ width: (clock / END_MINUTE) * 100 + '%' }"></div>
            </div>
            <div class="clock-caption">
                {{ Math.round((clock / END_MINUTE) * 100) }}% complete
            </div>
        </div>

        <!-- Team score comparison -->
        <div class="score-panel">
            <div class="score-team">
                <span class="score-label">Your Team</span>
                <span class="score-value user">{{ Math.round(result.userTeamScore) }}</span>
            </div>
            <div class="score-vs">VS</div>
            <div class="score-team">
                <span class="score-label">Opponent</span>
                <span class="score-value opponent">{{ Math.round(result.opponentTeamScore) }}</span>
            </div>
        </div>

        <!-- Live event feed -->
        <div class="events-panel">
            <h3 class="panel-title">Live Match Feed</h3>
            <div class="events-list">
                <div v-for="(event, i) in events" :key="i" class="event-item" :class="[
                    event.team,
                    { visible: i <= revealedIndex, upcoming: i > revealedIndex },
                ]">
                    <span class="event-icon">{{ eventIcon(event.type) }}</span>
                    <span class="event-minute">{{ event.minute }}'</span>
                    <span class="event-desc">{{ event.description }}</span>
                </div>
                <p v-if="revealedIndex < 0" class="feed-empty">
                    Waiting for the action to begin…
                </p>
            </div>
        </div>

        <!-- Opponent lineup -->
        <div v-if="store.opponentRoster" class="opponent-panel">
            <h3 class="panel-title">Opponent Lineup</h3>
            <div class="opponent-list">
                <div v-for="slot in store.opponentRoster.slots" :key="slot.position" class="opponent-item">
                    <span class="opp-pos">{{ slot.position }}</span>
                    <span class="opp-player">{{ playerName(slot.playerId!) }}</span>
                    <span class="opp-hero">
                        {{ heroName(store.opponentRoster.heroAssignments.find((a) => a.playerId === slot.playerId)?.heroId ?? "") }}
                    </span>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped>
.simulation-battle {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.battle-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.battle-title {
    margin: 0;
    font-size: 1.4rem;
    color: var(--dota-text);
}

.battle-sub {
    margin: 0.25rem 0 0;
    color: var(--dota-muted);
    font-size: 0.9rem;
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

.clock-panel {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
}

.clock {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
}

.clock-minute {
    font-size: 3rem;
    font-weight: 800;
    color: var(--dota-gold);
    line-height: 1;
}

.clock-label {
    font-size: 0.85rem;
    color: var(--dota-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.clock-track {
    width: 100%;
    height: 10px;
    border-radius: 5px;
    background: var(--dota-bg);
    overflow: hidden;
}

.clock-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--dota-gold), var(--dota-green));
    transition: width 0.2s linear;
}

.clock-caption {
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.score-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 1.25rem;
}

.score-team {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 120px;
}

.score-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
}

.score-value {
    font-size: 2.2rem;
    font-weight: 800;
}

.score-value.user {
    color: var(--dota-green);
}

.score-value.opponent {
    color: var(--dota-red);
}

.score-vs {
    font-size: 1rem;
    font-weight: 700;
    color: var(--dota-muted);
}

.events-panel,
.opponent-panel {
    background: var(--dota-surface);
    border: 1px solid var(--dota-border);
    border-radius: 12px;
    padding: 1rem;
}

.panel-title {
    margin: 0 0 0.75rem;
    font-size: 0.85rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--dota-muted);
}

.events-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 320px;
    overflow-y: auto;
}

.event-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.4rem 0.6rem;
    border-radius: 6px;
    font-size: 0.85rem;
    background: var(--dota-bg);
    transition: opacity 0.3s;
}

.event-item.user {
    border-left: 3px solid var(--dota-green);
}

.event-item.opponent {
    border-left: 3px solid var(--dota-red);
}

.event-item.visible {
    opacity: 1;
}

.event-item.upcoming {
    opacity: 0.3;
}

.event-icon {
    font-size: 1rem;
}

.event-minute {
    font-weight: 700;
    color: var(--dota-gold);
    min-width: 2.5rem;
}

.event-desc {
    color: var(--dota-text);
}

.feed-empty {
    margin: 0;
    color: var(--dota-muted);
    font-size: 0.85rem;
    font-style: italic;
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
</style>
