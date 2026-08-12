<script setup lang="ts">
import { onMounted } from "vue";
import { useMatchStore } from "~/stores/match";
import { useDataStore } from "~/stores/data";

const store = useMatchStore();
const dataStore = useDataStore();

onMounted(() => {
  dataStore.ensureLoaded();
});
</script>

<template>
  <div class="app-shell">
    <AppHeader />

    <main class="app-main">
      <!-- Loading state while fetching data from OpenDota -->
      <div v-if="dataStore.loading && !dataStore.loaded" class="data-state">
        <div class="data-spinner" aria-hidden="true"></div>
        <p class="data-title">Loading Dota data…</p>
        <p class="data-sub">Fetching real heroes & pro players from OpenDota.</p>
      </div>

      <!-- Error state if the fetch failed -->
      <div v-else-if="dataStore.error && !dataStore.loaded" class="data-state">
        <p class="data-title">Couldn't load data</p>
        <p class="data-sub">{{ dataStore.error }}</p>
        <button type="button" class="data-retry" @click="dataStore.refresh()">
          Retry
        </button>
      </div>

      <!-- The game -->
      <template v-else>
        <RosterSelection v-if="store.phase === 'roster' || store.phase === 'setup'" />
        <RosterConfirm v-else-if="store.phase === 'confirm'" />
        <HeroSelection v-else-if="store.phase === 'hero'" />
        <SimulationBattle v-else-if="store.phase === 'simulation'" />
        <SimulationResult v-else-if="store.phase === 'result'" />
      </template>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem 1rem 3rem;
}

.data-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 4rem 1rem;
  gap: 0.5rem;
}

.data-spinner {
  width: 2.5rem;
  height: 2.5rem;
  border: 3px solid var(--dota-border, rgba(255, 255, 255, 0.15));
  border-top-color: var(--dota-accent, #e8b64c);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 0.5rem;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.data-title {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
}

.data-sub {
  color: var(--dota-muted);
  margin: 0;
  max-width: 32rem;
}

.data-retry {
  margin-top: 0.75rem;
  padding: 0.5rem 1.25rem;
  border: 1px solid var(--dota-border, rgba(255, 255, 255, 0.2));
  border-radius: 0.5rem;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-weight: 600;
}

.data-retry:hover {
  border-color: var(--dota-accent, #e8b64c);
  color: var(--dota-accent, #e8b64c);
}
</style>
