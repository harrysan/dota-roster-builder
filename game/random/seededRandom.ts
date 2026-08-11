/**
 * Seeded random utilities.
 *
 * Used so that generated opponents and simulation results are deterministic:
 * the same seed always produces the same outcome, even after a page reload.
 */

export type RandomGenerator = () => number;

/** FNV-1a 32-bit hash of a string seed. */
export function hashSeed(seed: string): number {
  let hash = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

/**
 * Create a deterministic random generator from a string seed.
 * Returns a function that produces values in [0, 1).
 */
export function createSeededRandom(seed: string): RandomGenerator {
  let state = hashSeed(seed);

  return () => {
    state += 0x6d2b79f5;

    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);

    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Derive a sub-seed from a base seed and a label.
 * This lets different parts of the game (opponent, simulation, hero picks)
 * use independent random streams from the same base seed.
 */
export function deriveSubSeed(baseSeed: string, label: string): string {
  return `${baseSeed}:${label}`;
}

/** Pick a random element from an array using a random generator. */
export function pickRandom<T>(random: RandomGenerator, items: T[]): T {
  if (items.length === 0) {
    throw new Error("Cannot pick from an empty array");
  }
  const index = Math.floor(random() * items.length);
  return items[index]!;
}

/** Shuffle an array in place using a random generator (Fisher-Yates). */
export function shuffle<T>(random: RandomGenerator, items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Return a random integer in [min, max] inclusive. */
export function randomInt(
  random: RandomGenerator,
  min: number,
  max: number
): number {
  return Math.floor(random() * (max - min + 1)) + min;
}
