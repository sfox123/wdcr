import { afterEach, describe, expect, it, vi } from "vitest";
import { memberEmail } from "./access";
import { samePerson } from "./people";

afterEach(() => vi.unstubAllEnvs());

describe("memberEmail", () => {
  it("finds the one approved address that fits a name", () => {
    vi.stubEnv("ALLOWED_EMAILS", "M.Fernando@example.org, p.arun@example.org");
    expect(memberEmail("Maya Fernando")).toBe("m.fernando@example.org");
    expect(memberEmail("Fernando, Maya (IWMI)")).toBe("m.fernando@example.org");
    expect(memberEmail("Arun Pillai")).toBe("p.arun@example.org");
  });

  it("knows a surname the team list leaves out", () => {
    vi.stubEnv("ALLOWED_EMAILS", "s.guniganti@example.org,s.other@example.org");
    expect(memberEmail("Surya Kiran")).toBe("s.guniganti@example.org");
    expect(samePerson("Surya Kiran", "Guniganti, Surya Kiran (IWMI)")).toBe(
      true,
    );
    expect(samePerson("Surya Kiran", "Kiran Other")).toBe(false);
  });

  it("does not guess", () => {
    vi.stubEnv("ALLOWED_EMAILS", "m.fernando@a.org,m.fernando@b.org");
    expect(memberEmail("Maya Fernando")).toBeUndefined();
    expect(memberEmail("Leena Joshi")).toBeUndefined();
    expect(memberEmail("")).toBeUndefined();
  });
});
