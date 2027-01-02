import { describe, expect, it } from "vitest";
import type { HubExport } from "./data";
import { displayName, samePerson, shortName } from "./people";
import { type Actor, checkMove, toWorkItem } from "./work";

const owner: Actor = {
  name: "Person, Ann (IWMI)",
  email: "ann@example.org",
  isAdmin: false,
};
const lead: Actor = {
  name: "Lead, Lee (IWMI)",
  email: "lee@example.org",
  isAdmin: false,
};
const other: Actor = {
  name: "Other Body",
  email: "other@example.org",
  isAdmin: false,
};
const project = { id: "p", name: "P", lead: "Lee Lead" };
const none = { note: "", hasFile: false };
const full = { note: "Ready", hasFile: true };

function deliverable(
  status: string,
  over: Partial<HubExport["deliverables"][number]> = {},
) {
  return toWorkItem(
    {
      kind: "deliverable",
      record: {
        id: "1",
        project: "p",
        title: "D",
        type: "Report",
        owner: "Ann Person",
        due: "",
        status,
        progress: 40,
        notes: "",
        ...over,
      },
    },
    project,
    [],
  );
}

describe("names", () => {
  it("matches Microsoft names with roster names", () => {
    expect(displayName("Person, Ann (IWMI)")).toBe("Ann Person");
    expect(samePerson("Person, Ann (IWMI)", "Ann Person")).toBe(true);
    expect(samePerson("Ann Person", "Ann Other")).toBe(false);
    expect(samePerson("", "")).toBe(false);
  });
});

describe("first names", () => {
  it("shortens team members only, and tells namesakes apart", () => {
    const team = ["Ann Person", "Bo Helper", "Bo Stone"];
    expect(shortName("Person, Ann (IWMI)", team)).toBe("Ann");
    expect(shortName("Bo Helper", team)).toBe("Bo H.");
    expect(shortName("Outside Author", team)).toBe("Outside Author");
  });
});

describe("moving work", () => {
  it("lets the owner start, but not a bystander", () => {
    const item = deliverable("Not started");
    expect(item.stage).toBe("pending");
    expect(checkMove(item, "doing", owner, none)).toBeNull();
    expect(checkMove(item, "doing", other, none)).toBe("not_allowed");
  });

  it("lets anyone take work that has no owner", () => {
    const item = deliverable("Not started", { owner: "Unassigned" });
    expect(checkMove(item, "doing", other, none)).toBeNull();
  });

  it("asks for a reason, a note and a file when they matter", () => {
    const item = deliverable("In progress");
    expect(checkMove(item, "blocked", owner, none)).toBe("reason_required");
    expect(checkMove(item, "review", owner, none)).toBe("note_required");
    expect(
      checkMove(item, "review", owner, { note: "Ready", hasFile: false }),
    ).toBe("file_required");
    expect(checkMove(item, "review", owner, full)).toBeNull();
  });

  it("never skips approval", () => {
    expect(checkMove(deliverable("In progress"), "done", lead, full)).toBe(
      "submit_first",
    );
    const submitted = deliverable("Ready for approval");
    expect(checkMove(submitted, "done", owner, full)).toBe(
      "approve_not_allowed",
    );
    expect(checkMove(submitted, "done", lead, none)).toBeNull();
  });

  it("asks the lead, not an administrator or whoever set it up", () => {
    const admin = { ...other, isAdmin: true };
    const by = (over: Partial<typeof project> & object, who: Actor) =>
      checkMove(
        {
          ...deliverable("Ready for approval"),
          project: { ...project, ...over },
        },
        "done",
        who,
        none,
      );
    expect(by({}, admin)).toBe("approve_not_allowed");
    expect(by({ creatorEmail: other.email } as object, other)).toBe(
      "approve_not_allowed",
    );
    // An outside lead cannot sign in, so the co-lead approves.
    const outside = { leadOutside: true, coLead: "Other Body" } as object;
    expect(by(outside, other)).toBeNull();
    expect(by(outside, lead)).toBe("approve_not_allowed");
    // Nobody to ask on the team: an administrator steps in.
    expect(by({ leadOutside: true } as object, admin)).toBeNull();
    expect(by({ lead: "" }, admin)).toBeNull();
    // The co-lead may check the lead's own work.
    const own = {
      ...deliverable("Ready for approval", { owner: "Lee Lead" }),
      project: { ...project, coLead: "Other Body" },
    };
    expect(checkMove(own, "done", other, none)).toBeNull();
  });

  it("needs a comment to return or reopen, and keeps progress", () => {
    const submitted = deliverable("Ready for approval");
    expect(submitted.progress).toBe(40);
    expect(checkMove(submitted, "doing", lead, none)).toBe("comment_required");
    expect(checkMove(submitted, "doing", lead, full)).toBeNull();
    expect(checkMove(submitted, "doing", owner, none)).toBeNull();
    const done = deliverable("Done");
    expect(done.progress).toBe(100);
    expect(checkMove(done, "doing", owner, full)).toBe("approve_not_allowed");
    expect(checkMove(done, "doing", lead, none)).toBe("comment_required");
  });

  it("uses the owner's email when there is one", () => {
    const item = deliverable("In progress", { ownerEmail: "x@example.org" });
    expect(checkMove(item, "pending", owner, none)).toBe("not_allowed");
  });
});
