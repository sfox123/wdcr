import { describe, expect, it } from "vitest";
import type { HubExport } from "./data";
import { displayName, samePerson } from "./people";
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
