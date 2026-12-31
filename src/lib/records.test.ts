import { describe, expect, it } from "vitest";
import { listProjects, noFilter, projectsOf } from "./project-list";
import {
  checkDelete,
  editProfile,
  editProject,
  editTask,
  type Project,
  profileSchema,
  projectSchema,
  taskSchema,
} from "./records";
import { sampleHub } from "./sample-data";
import { type Actor, isOwner, toWorkItem, workItems } from "./work";

const now = new Date("2026-12-31T05:00:00Z");
const actor = (name: string, isAdmin = false): Actor => ({
  name,
  email: `${name.toLowerCase().replace(" ", ".")}@example.org`,
  isAdmin,
});
const project: Project = {
  id: "p",
  name: "Rivers",
  lead: "Lee Lead",
  members: ["Mia Member"],
  updatedAt: "t1",
};
const input = (over: object = {}) =>
  projectSchema.parse({ id: "p", seen: "t1", name: "Rivers", ...over });

describe("projects", () => {
  it("needs only a name", () => {
    expect(projectSchema.safeParse({ name: "Rivers" }).success).toBe(true);
    expect(projectSchema.safeParse({ name: "" }).success).toBe(false);
    expect(
      projectSchema.safeParse({
        name: "Rivers",
        start: "2027-02-01",
        end: "2027-01-01",
      }).success,
    ).toBe(false);
  });

  it("lets the project team edit, but only the lead pass on the lead", () => {
    const edit = (name: string, over: object = { lead: "Lee Lead" }) =>
      editProject(project, input(over), actor(name), now, "p");
    expect(edit("Mia Member")).toMatchObject({ next: { name: "Rivers" } });
    expect(edit("Other Body")).toEqual({ error: "not_allowed" });
    expect(edit("Mia Member", { lead: "Mia Member" })).toEqual({
      error: "lead_only",
    });
    expect(edit("Lee Lead", { lead: "Mia Member" })).toMatchObject({
      next: { lead: "Mia Member" },
    });
  });

  it("does not overwrite a change the person has not seen", () => {
    expect(
      editProject(
        project,
        input({ seen: "t0", lead: "Lee Lead" }),
        actor("Lee Lead"),
        now,
        "p",
      ),
    ).toEqual({ error: "changed_elsewhere" });
  });
});

describe("tasks shared by several people", () => {
  const made = editTask(
    undefined,
    project,
    taskSchema.parse({
      title: "Read papers",
      project: "p",
      owner: "Ann Person",
      helpers: ["Ann Person", "Bo Helper"],
    }),
    actor("Lee Lead"),
    now,
    "t",
  );
  if ("error" in made) throw new Error(made.error);

  it("counts a helper as an owner, once", () => {
    expect(made.next.helpers).toEqual(["Bo Helper"]);
    const item = toWorkItem({ kind: "task", record: made.next }, project, []);
    expect(isOwner(item, actor("Bo Helper"))).toBe(true);
    expect(isOwner(item, actor("Other Body"))).toBe(false);
  });

  it("keeps the trail of progress", () => {
    const update = (id: string, day: string, progress: number) => ({
      id,
      deliverable: "",
      task: "t",
      project: "p",
      by: "Ann Person",
      date: day,
      note: "",
      progress,
      status: "",
    });
    const item = toWorkItem(
      { kind: "task", record: { ...made.next, progress: 40 } },
      project,
      [
        update("1", "2026-12-01", 20),
        update("2", "2026-12-05", 20),
        update("3", "2026-12-09", 40),
      ],
    );
    expect(item.trail.map((step) => step.progress)).toEqual([20, 40]);
  });
});

describe("staff time", () => {
  const time = profileSchema.parse({
    person: "Ann Person",
    title: "Researcher",
    time: [{ project: "p", percent: 60 }],
  });
  it("is changed by that person or an administrator only", () => {
    const by = (who: Actor) => editProfile(undefined, time, who, now);
    expect(by(actor("Ann Person"))).toHaveProperty("next");
    expect(by(actor("Other Body", true))).toHaveProperty("next");
    expect(by(actor("Other Body"))).toEqual({ error: "not_allowed" });
  });
});

describe("finding projects", () => {
  const data = sampleHub("2026-12-31", "Sam Perera");

  it("filters and groups", () => {
    const groups = listProjects(data.projects, {
      ...noFilter,
      person: "Kofi Mensah",
      group: "category",
    });
    expect(groups.map((group) => group.label)).toEqual([
      "Data",
      "Drought",
      "Floods",
      "Mapping",
    ]);
    const found = listProjects(data.projects, {
      ...noFilter,
      text: "weather office",
      group: "none",
    });
    expect(found[0].projects.map((item) => item.id)).toEqual(["flood"]);
  });

  it("links people through teams, work and staff time", () => {
    expect(projectsOf(data, "Tomas Rivera").map((item) => item.id)).toEqual([
      "drought",
      "wetland",
    ]);
  });

  it("will not delete a project or deliverable that still has work", () => {
    const admin = actor("Sam Perera", true);
    expect(checkDelete(data, "project", "flood", admin)).toBe("has_work");
    expect(checkDelete(data, "deliverable", "d3", admin)).toBe("has_work");
    expect(checkDelete(data, "deliverable", "d4", admin)).toBeNull();
    expect(checkDelete(data, "task", "t1", actor("Other Body"))).toBe(
      "not_allowed",
    );
    expect(workItems(data).length).toBe(32);
  });
});
