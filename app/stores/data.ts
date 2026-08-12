import { defineStore } from "pinia";
import type { GameDataset } from "~/../game/data/registry";
import { setDataset } from "~/../game/data/registry";
import { loadOpenDotaDataset } from "~/utils/opendota";

/**
 * Storage key for caching the OpenDota dataset.
 *
 * The version suffix is bumped whenever the dataset shape or mapping changes,
 * so stale caches from older builds are invalidated and refetched.
 */
const CACHE_KEY = "dota-roster-builder:opendota:v2";

/** How long the cached dataset is considered fresh (24 hours). */
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CachedDataset {
  fetchedAt: number;
  dataset: GameDataset;
}

/** Read the cached dataset from localStorage, if present and fresh. */
function readCache(): GameDataset | null {
  if (typeof localStorage === "undefined") {
    return null;
  }
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as CachedDataset;
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
      return null;
    }
    return parsed.dataset;
  } catch {
    return null;
  }
}

/** Write the dataset to the localStorage cache. */
function writeCache(dataset: GameDataset): void {
  if (typeof localStorage === "undefined") {
    return;
  }
  try {
    const payload: CachedDataset = { fetchedAt: Date.now(), dataset };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors (e.g. quota exceeded).
  }
}

export const useDataStore = defineStore("data", {
  state: () => ({
    /** Whether data is currently being fetched from OpenDota. */
    loading: false,
    /** Error message if the last load failed. */
    error: null as string | null,
    /** Whether the dataset has been loaded (from cache or network). */
    loaded: false,
    /** When the dataset was last fetched from the network. */
    fetchedAt: null as number | null,
  }),

  actions: {
    /**
     * Ensure the dataset is loaded. Uses the cache if fresh, otherwise
     * fetches from OpenDota and populates the game registry.
     */
    async ensureLoaded(force = false): Promise<void> {
      if (this.loaded && !force) {
        return;
      }

      // Try the cache first.
      if (!force) {
        const cached = readCache();
        if (cached) {
          setDataset(cached);
          this.loaded = true;
          this.fetchedAt = Date.now();
          return;
        }
      }

      this.loading = true;
      this.error = null;
      try {
        const dataset = await loadOpenDotaDataset();
        setDataset(dataset);
        writeCache(dataset);
        this.loaded = true;
        this.fetchedAt = Date.now();
      } catch (err) {
        this.error =
          err instanceof Error
            ? err.message
            : "Failed to load data from OpenDota.";
      } finally {
        this.loading = false;
      }
    },

    /** Force a refresh from OpenDota, ignoring the cache. */
    async refresh(): Promise<void> {
      await this.ensureLoaded(true);
    },
  },
});
