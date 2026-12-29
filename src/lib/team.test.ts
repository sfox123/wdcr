import { describe, expect, it } from "vitest";
import { defaultSeed, isMale, MAX_SEED, randomSeed } from "./avatar";
import { startingTeam, withMember } from "./team";

describe("withMember", () => {
  it("keeps the starting team when the first person is added", () => {
    expect(withMember(undefined, "Maya Fernando")).toEqual([
      ...startingTeam,
      "Maya Fernando",
    ]);
  });

  it("adds to a saved list and spots the same person written differently", () => {
    expect(withMember(["A B"], "C D")).toEqual(["A B", "C D"]);
    expect(withMember(undefined, "Amarnath, Giriraj (IWMI)")).toBeNull();
  });
});

describe("avatars", () => {
  it("starts everyone with a male face", () => {
    for (const name of startingTeam) {
      expect(isMale(defaultSeed(name))).toBe(true);
      expect(defaultSeed(name)).toBeLessThanOrEqual(MAX_SEED);
    }
  });

  it("draws random faces of the kind asked for", () => {
    for (let i = 0; i < 200; i++) {
      expect(isMale(randomSeed("male"))).toBe(true);
      expect(isMale(randomSeed("female"))).toBe(false);
    }
  });
});
