import { describe, expect, it } from "vitest";
import { typedPlace, withPlace } from "./place-text";
import { findPlaces } from "./places";

describe("place search", () => {
  it("finds a district with its province and country", () => {
    expect(findPlaces("anuradh")[0]).toEqual({
      name: "Anuradhapura District",
      area: "North Central Province",
      country: "Sri Lanka",
    });
  });
  it("puts the chosen countries first", () => {
    expect(findPlaces("central")[0].country).not.toBe("Zambia");
    expect(findPlaces("central", ["Zambia"])[0].country).toBe("Zambia");
  });
  it("ignores accents and needs two letters", () => {
    expect(findPlaces("sao paulo")[0].country).toBe("Brazil");
    expect(findPlaces("a")).toEqual([]);
  });
  it("adds to a list of places", () => {
    expect(typedPlace("Kandy District, Jaf")).toBe("Jaf");
    expect(withPlace("Kandy District, Jaf", "Jaffna District")).toBe(
      "Kandy District, Jaffna District",
    );
    expect(withPlace("Jaf", "Jaffna District")).toBe("Jaffna District");
  });
});
