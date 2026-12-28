import { describe, expect, it } from "vitest";
import { loadHubData } from "./data";

describe("WDCR export", () => {
  it("keeps the real roster and imported records", () => {
    const data = loadHubData();
    expect(data.config.team.members).toHaveLength(7);
    expect(data.projects).toHaveLength(2);
    expect(data.deliverables).toHaveLength(3);
    expect(data.meetings).toHaveLength(1);
  });
});
