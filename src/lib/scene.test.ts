import { describe, expect, it } from "vitest";
import { elementSchema, mergeScene, type SceneElement } from "./scene";

const now = 1_800_000_000_000;
const note = (id: string, over: Partial<SceneElement> = {}): SceneElement => ({
  id,
  type: "text",
  version: 1,
  versionNonce: 5,
  updated: now,
  isDeleted: false,
  ...over,
});

describe("joining drawings", () => {
  it("keeps what both people added", () => {
    expect(mergeScene([note("a")], [note("b")], now).map((e) => e.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("takes the later version, whoever saves last", () => {
    const old = note("a", { version: 2 });
    const later = note("a", { version: 3 });
    expect(mergeScene([old], [later], now)).toEqual([later]);
    expect(mergeScene([later], [old], now)).toEqual([later]);
  });

  it("settles a tie the same way in both directions", () => {
    const x = note("a", { versionNonce: 1 });
    const y = note("a", { versionNonce: 9 });
    expect(mergeScene([x], [y], now)).toEqual(mergeScene([y], [x], now));
  });

  it("does not bring back something just deleted", () => {
    const gone = note("a", { version: 4, isDeleted: true });
    expect(mergeScene([gone], [note("a")], now)).toEqual([gone]);
    expect(mergeScene([gone], [], now + 2 * 864e5)).toEqual([]);
  });

  it("refuses embeds and pictures", () => {
    for (const type of ["embeddable", "iframe", "image"])
      expect(elementSchema.safeParse({ ...note("a"), type }).success).toBe(
        false,
      );
  });
});
