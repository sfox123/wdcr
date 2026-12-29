import { afterEach, describe, expect, it, vi } from "vitest";
import { memberEmail } from "./access";

afterEach(() => vi.unstubAllEnvs());

describe("memberEmail", () => {
  it("finds the one approved address that fits a name", () => {
    vi.stubEnv("ALLOWED_EMAILS", "M.Fernando@example.org, p.arun@example.org");
    expect(memberEmail("Maya Fernando")).toBe("m.fernando@example.org");
    expect(memberEmail("Fernando, Maya (IWMI)")).toBe("m.fernando@example.org");
    expect(memberEmail("Arun Pillai")).toBe("p.arun@example.org");
  });

  it("does not guess", () => {
    vi.stubEnv("ALLOWED_EMAILS", "m.fernando@a.org,m.fernando@b.org");
    expect(memberEmail("Maya Fernando")).toBeUndefined();
    expect(memberEmail("Leena Joshi")).toBeUndefined();
    expect(memberEmail("")).toBeUndefined();
  });
});
