<script setup lang="ts">
import { computed } from "vue";
import { useMatchStore } from "~/stores/match";
import { formatPercent, formatScore } from "~/utils/format";
import type { ScoreBreakdown } from "~/../game/types/domain";

const store = useMatchStore();

const result = computed(() => store.result);

/** Human-readable labels for each breakdown metric. */
const BREAKDOWN_LABELS: Record<keyof ScoreBreakdown, string> = {
    playerRating: "Player Rating",
    comfort: "Comfort",
    roleFit: "Role Fit",
    composition: "Composition",
    counter: "Counter",
    synergy: "Synergy",
};

/** The breakdown metrics in display order. */
const BREAKDOWN_KEYS = Object.keys(BREAKDOWN_LABELS) as (keyof ScoreBreakdown)[];

/** Format the match duration in seconds. */
function formatDuration(ms: number): string {
    return `${(ms / 1000).toFixed(1)}s`;
}

/** Start a brand new match. */
function onNewMatch() {
    store.resetMatch();
}

/** Go back to hero selection. */
function onBackToHeroes() {
    store.goToPhase("hero");
}
</script>

<template>
    <section v-if="result" class="simulation-result">
        <!-- Result banner -->
        <div class="result-banner" :class="result.victory ? 'win' : 'loss'">
            <div class="banner-icon">{{ result.victory ? "🏆" : "💀" }}</div>
            <div class="banner-text">
                <h2 class="banner-title">
                    {{ result.victory ? "Victory!" : "Defeat" }}
                </h2>
                <p class="banner-sub">
                    Win probability was {{ formatPercent(result.winProbability) }}
                    · Simulated in {{ formatDuration(result.durationMs) }}
                </p>
            </div>
        </div>

        <!-- Team score comparison -->
        <div class="score-panel">
            <div class="score-team">
                <span class="score-label">Your Team</span>
                <span class="score-value">{{ formatScore(result.userTeamScore) }}</span>
            </div>
            <div class="score-vs">VS</div>
            <div class="score-team opponent">
                <span class="score-label">Opponent</span>
                <span class="score-value">{{ formatScore(result.opponentTeamScore) }}</span>
            </div>
        </div>

        <!-- Breakdown comparison -->
        <div class="breakdown-panel">
            <h3 class="panel-title">Score Breakdown</h3>
            <div class="breakdown-grid">
                <div v-for="key in BREAKDOWN_KEYS" :key="key" class="breakdown-row">
                    <span class="breakdown-label">{{ BREAKDOWN_LABELS[key] }}</span>
                    <div class="breakdown-bars">
                        <div class="bar user">
                            <div class="bar-fill" :style="{ width: result.userBreakdown[key] + '%' }"></div>
                        </div>
                        <div class="bar opponent">
                            <div class="bar-fill" :style="{ width: result.opponentBreakdown[key] + '%' }"></div>
                        </div>
                    </div>
                    <div class="breakdown-values">
                        <span>{{ formatScore(result.userBreakdown[key]) }}</span>
                        <span>{{ formatScore(result.opponentBreakdown[key]) }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Strengths & weaknesses -->
        <div class="analysis-grid">
            <div class="analysis-panel">
                <h3 class="panel-title good">Strengths</h3>
                <ul v-if="result.strengths.length" class="analysis-list">
                    <li v-for="(s, i) in result.strengths" :key="i">✓ {{ s }}</li>
                </ul>
                <p v-else class="analysis-empty">No notable strengths.</p>
            </div>
            <div class="analysis-panel">
                <h3 class="panel-title bad">Weaknesses</h3>
                <ul v-if="result.weaknesses.length" class="analysis-list">
                    <li v-for="(w, i) in result.weaknesses" :key="i">✗ {{ w }}</li>
                </ul>
                <p v-else class="analysis-empty">No notable weaknesses.</p>
            </div>
        </div>

        <!-- Match events timeline -->
        <div class="events-panel">
            <h3 class="panel-title">Match Timeline</h3>
            <div class="events-list">
                <div v-for="(event, i) in result.events" :key="i" class="event-item" :class="event.team">
                    <span class="event-minute">{{ event.minute }}'</span>
                    <span class="event-desc">{{ event.description }}</span>
                </div>
            </div>
        </div>

        <div class="actions">
            <button type="button" class="btn btn-ghost" @click="onBackToHeroes">
                ← Change Heroes
            </button>
            <button type="button" class="btn btn-primary" @click="onNewMatch">
                New Match
            </button>
        </div>
    </section>
</template>

<style scoped>
.simulation-result {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.result-banner {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-radius: 12px;
    padding: 1.25rem;
    border: 1px solid var(--dota-border);
}

.result-banner.win {
    background: rgba(63, 185, 80, 0.12);
    border-color: rgba(63, 185, 80, 0.5);
}

.result-banner.loss {
    background: rgba(248, 81, 73, 0.12);
    border-color: rgba(248, 81, 73, 0.5);
}

.banner-icon {
    font-size: 2.5rem;
}

.banner-title {
    margin: 0;
    font-size: 1.6rem;
}

.result-banner.win .banner-title {
    color: var(--dota-green);
}

.result-banner.loss .banner-title {
    color: var(--dota-red);
}

.banner-sub {
    margin: 0.25rem 0 0;
    color: var(--dota-muted);
    font-size: 0.85rem;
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
    color: var(--dota-green);
}

.score-team.opponent .score-value {
    color: var(--dota-red);
}

.score-vs {
    font-size: 1rem;
    font-weight: 700;
    color: var(--dota-muted);
}

.breakdown-panel,
.analysis-panel,
.events-panel {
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

.panel-title.good {
    color: var(--dota-green);
}

.panel-title.bad {
    color: var(--dota-red);
}

.breakdown-grid {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.breakdown-row {
    display: grid;
    grid-template-columns: 110px 1fr 60px;
    gap: 0.75rem;
    align-items: center;
}

.breakdown-label {
    font-size: 0.8rem;
    color: var(--dota-muted);
}

.breakdown-bars {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.bar {
    height: 8px;
    border-radius: 4px;
    background: var(--dota-bg);
    overflow: hidden;
}

.bar.user .bar-fill {
    background: var(--dota-green);
    height: 100%;
}

.bar.opponent .bar-fill {
    background: var(--dota-red);
    height: 100%;
}

.breakdown-values {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 0.8rem;
    font-weight: 600;
}

.breakdown-values span:first-child {
    color: var(--dota-green);
}

.breakdown-values span:last-child {
    color: var(--dota-red);
}

.analysis-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}

.analysis-list {
    margin: 0;
    padding-left: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.analysis-list li {
    font-size: 0.85rem;
}

.analysis-empty {
    margin: 0;
    color: var(--dota-muted);
    font-size: 0.85rem;
}

.events-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 300px;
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
}

.event-item.user {
    border-left: 3px solid var(--dota-green);
}

.event-item.opponent {
    border-left: 3px solid var(--dota-red);
}

.event-minute {
    font-weight: 700;
    color: var(--dota-gold);
    min-width: 2.5rem;
}

.event-desc {
    color: var(--dota-text);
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

@media (max-width: 640px) {
    .analysis-grid {
        grid-template-columns: 1fr;
    }

    .breakdown-row {
        grid-template-columns: 90px 1fr 50px;
    }
}
</style>
