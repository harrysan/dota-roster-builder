<script setup lang="ts">
import { useMatchStore } from "~/stores/match";

const store = useMatchStore();
</script>

<template>
  <div class="app-shell">
    <AppHeader />

    <main class="app-main">
      <RosterSelection v-if="store.phase === 'roster' || store.phase === 'setup'" />
      <RosterConfirm v-else-if="store.phase === 'confirm'" />
      <HeroSelection v-else-if="store.phase === 'hero'" />
      <SimulationBattle v-else-if="store.phase === 'simulation'" />
      <SimulationResult v-else-if="store.phase === 'result'" />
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

.empty-state {
  text-align: center;
  color: var(--dota-muted);
  padding: 3rem 0;
}
</style>
