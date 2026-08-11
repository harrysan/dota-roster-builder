import { describe, it, expect } from "vitest";
import {
  createSeededRandom,
  deriveSubSeed,
  hashSeed,
  pickRandom,
  randomInt,
  shuffle,
} from "../game/random/seededRandom";

describe("seeded random", () => {
  it("produces deterministic values for the same seed", () => {
    const a = createSeededRandom("test-seed");
    const b = createSeededRandom("test-seed");
    const aValues = [a(), a(), a(), a()];
    const bValues = [b(), b(), b(), b()];
    expect(aValues).toEqual(bValues);
  });

  it("produces different values for different seeds", () => {
    const a = createSeededRandom("seed-a");
    const b = createSeededRandom("seed-b");
    expect(a()).not.toBe(b());
  });

  it("produces values in [0, 1)", () => {
    const random = createSeededRandom("range-test");
    for (let i = 0; i < 100; i += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("hashSeed is deterministic and 32-bit", () => {
    const h1 = hashSeed("hello");
    const h2 = hashSeed("hello");
    expect(h1).toBe(h2);
    expect(h1).toBeGreaterThanOrEqual(0);
    expect(h1).toBeLessThanOrEqual(0xffffffff);
  });

  it("deriveSubSeed produces distinct sub-seeds", () => {
    expect(deriveSubSeed("base", "opponent")).not.toBe(
      deriveSubSeed("base", "simulation")
    );
  });

  it("shuffle is deterministic for the same seed", () => {
    const items = [1, 2, 3, 4, 5];
    const a = shuffle(createSeededRandom("s"), items);
    const b = shuffle(createSeededRandom("s"), items);
    expect(a).toEqual(b);
  });

  it("pickRandom returns an element from the array", () => {
    const items = ["a", "b", "c"];
    const picked = pickRandom(createSeededRandom("p"), items);
    expect(items).toContain(picked);
  });

  it("randomInt is within the inclusive range", () => {
    const random = createSeededRandom("r");
    for (let i = 0; i < 50; i += 1) {
      const value = randomInt(random, 5, 10);
      expect(value).toBeGreaterThanOrEqual(5);
      expect(value).toBeLessThanOrEqual(10);
    }
  });
});
