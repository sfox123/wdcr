import { countriesOf } from "./countries";
import type { HubExport } from "./data";
import { samePerson } from "./people";
import type { Project } from "./records";

export type ProjectFilter = {
  text: string;
  status: string;
  person: string;
  category: string;
  subcategory: string;
  donor: string;
  country: string;
  group: "status" | "category" | "lead" | "donor" | "country" | "none";
};

export const noFilter: ProjectFilter = {
  text: "",
  status: "",
  person: "",
  category: "",
  subcategory: "",
  donor: "",
  country: "",
  group: "status",
};

/** Everyone named on a project, the lead first. */
export const projectPeople = (project: Project) =>
  [project.lead ?? "", project.coLead ?? "", ...(project.members ?? [])].filter(
    (name, index, all) =>
      name && all.findIndex((other) => samePerson(other, name)) === index,
  );

/** What someone is part of: as lead or member, through work, or staff time. */
export function projectsOf(data: HubExport, person: string): Project[] {
  const linked = new Set([
    ...data.deliverables
      .filter((item) => samePerson(item.owner, person))
      .map((item) => item.project),
    ...data.tasks
      .filter((task) =>
        [task.owner, ...(task.helpers ?? [])].some((name) =>
          samePerson(name, person),
        ),
      )
      .map((task) => task.project),
    ...(data.profiles ?? [])
      .filter((profile) => samePerson(profile.person, person))
      .flatMap((profile) => profile.time.map((row) => row.project)),
  ]);
  return data.projects.filter(
    (project) =>
      linked.has(project.id) ||
      projectPeople(project).some((name) => samePerson(name, person)),
  );
}

const statusOrder = ["Active", "Planned", "On hold", "Completed"];

export function listProjects(
  projects: Project[],
  filter: ProjectFilter,
): Array<{ label: string; projects: Project[] }> {
  const words = filter.text.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = projects
    .filter((project) => {
      const text = [
        project.name,
        project.description,
        project.category,
        project.subcategory,
        ...countriesOf(project),
        project.donor,
        project.location,
        ...projectPeople(project),
        ...(project.partners ?? []),
        ...(project.consultants ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (!filter.status || project.status === filter.status) &&
        (!filter.category || project.category === filter.category) &&
        (!filter.subcategory || project.subcategory === filter.subcategory) &&
        (!filter.donor || project.donor === filter.donor) &&
        (!filter.country || countriesOf(project).includes(filter.country)) &&
        (!filter.person ||
          projectPeople(project).some((name) =>
            samePerson(name, filter.person),
          ))
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const { group } = filter;
  if (group === "none") return [{ label: "", projects: shown }];

  const groups = new Map<string, Project[]>();
  for (const project of shown) {
    // A project in two countries is listed under both.
    const labels =
      group === "country" ? countriesOf(project) : [project[group] ?? ""];
    for (const name of labels.length ? labels : [""]) {
      const label = name || "Not set";
      groups.set(label, [...(groups.get(label) ?? []), project]);
    }
  }
  const place = (label: string) =>
    label === "Not set"
      ? 99
      : group === "status"
        ? (statusOrder.indexOf(label) + 50) % 50
        : 0;
  return [...groups]
    .map(([label, items]) => ({ label, projects: items }))
    .sort(
      (a, b) =>
        place(a.label) - place(b.label) || a.label.localeCompare(b.label),
    );
}
