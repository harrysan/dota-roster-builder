<script setup lang="ts">
import { useMatchStore } from "~/stores/match";
import { DIFFICULTY_LABELS } from "~/utils/format";
import type { Difficulty } from "~/../game/types/domain";

const store = useMatchStore();

const difficulties: Difficulty[] = ["easy", "normal", "hard"];

function onReset() {
    if (confirm("Reset the current match? All progress will be lost.")) {
        store.resetMatch();
    }
}
</script>

<template>
    <header class="app-header">
        <div class="header-inner">
            <div class="brand">
                <span class="brand-icon">⚔️</span>
                <div>
                    <h1 class="brand-title">Dota Roster Builder</h1>
                    <p class="brand-sub">Hero Matchup & Roster Planner</p>
                </div>
            </div>

            <div class="header-controls">
                <div class="difficulty-select" aria-label="Difficulty">
                    <span class="control-label">Difficulty</span>
                    <div class="segmented">
                        <button v-for="d in difficulties" :key="d" type="button" class="seg-btn"
                            :class="{ active: store.difficulty === d }" @click="store.setDifficulty(d)">
                            {{ DIFFICULTY_LABELS[d] }}
                        </button>
                    </div>
                </div>

                <button type="button" class="btn btn-ghost" @click="onReset">
                    Reset
                </button>
            </div>
        </div>
    </header>
</template>

<style scoped>
.app-header {
    background: var(--dota-surface);
    border-bottom: 1px solid var(--dota-border);
    padding: 0.75rem 1rem;
    position: sticky;
    top: 0;
    z-index: 20;
}

.header-inner {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
}

.brand {
    display: flex;
    align-items: center;
    gap: 0.6rem;
}

.brand-icon {
    font-size: 1.6rem;
}

.brand-title {
    font-size: 1.1rem;
    font-weight: 700;
    margin: 0;
    color: var(--dota-gold);
}

.brand-sub {
    font-size: 0.72rem;
    margin: 0;
    color: var(--dota-muted);
}

.header-controls {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
}

.difficulty-select {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.control-label {
    font-size: 0.75rem;
    color: var(--dota-muted);
}

.segmented {
    display: inline-flex;
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    overflow: hidden;
}

.seg-btn {
    background: transparent;
    border: none;
    color: var(--dota-muted);
    padding: 0.35rem 0.8rem;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
}

.seg-btn:hover {
    background: rgba(255, 255, 255, 0.05);
}

.seg-btn.active {
    background: var(--dota-gold);
    color: #1a1405;
    font-weight: 600;
}

.btn {
    border: 1px solid var(--dota-border);
    border-radius: 8px;
    padding: 0.45rem 0.9rem;
    font-size: 0.85rem;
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
</style>
