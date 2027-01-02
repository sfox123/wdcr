"use client";

import { useMemo, useState } from "react";
import type { z } from "zod";
import { Dashboard } from "@/components/dashboard";
import { type HubActions, HubActionsProvider } from "@/components/hub-actions";
import type { HubExport, Idea } from "@/lib/data";
import { uploadLimits } from "@/lib/files";
import { displayName, personKey } from "@/lib/people";
import {
  aboutSchema,
  articleSchema,
  checkDelete,
  deliverableSchema,
  type Edit,
  editArticle,
  editDeliverable,
  editNote,
  editPartner,
  editProfile,
  editProject,
  editSession,
  editTask,
  noteSchema,
  partnerSchema,
  profileSchema,
  projectSchema,
  type Saved,
  sessionSchema,
  taskSchema,
} from "@/lib/records";
import { sampleHub, sampleScene } from "@/lib/sample-data";
import { mergeScene, type Scene } from "@/lib/scene";
import { applyChange } from "@/lib/work-change";

const email = "sample@example.org";

/** The real hub on invented data, kept in this browser tab only. */
export function SampleHub({
  today,
  userName,
}: {
  today: string;
  userName: string;
}) {
  const [data, setData] = useState<HubExport>(() =>
    sampleHub(today, displayName(userName)),
  );

  const [scenes] = useState(
    () => new Map<string, Scene>([["s1", { rev: 1, elements: sampleScene() }]]),
  );

  const actions = useMemo<HubActions>(() => {
    const actor = { name: userName, email, isAdmin: true };
    const find = <T extends { id: string }>(list: T[] = [], id?: string) =>
      list.find((item) => item.id === id);
    /** The same checks as the server, kept in this tab. */
    const save = <S extends z.ZodType, T>(
      schema: S,
      input: unknown,
      list:
        | "projects"
        | "deliverables"
        | "tasks"
        | "meetings"
        | "sessions"
        | "articles"
        | "partners",
      edit: (value: z.output<S>, id: string) => Edit<T>,
      more?: (value: z.output<S>, id: string) => Partial<HubExport>,
    ): Saved => {
      const parsed = schema.safeParse(input);
      if (!parsed.success) return { ok: false, error: "invalid" };
      const known = (input as { id?: string }).id;
      const id = known ?? crypto.randomUUID();
      const result = edit(parsed.data, id);
      if ("error" in result) return { ok: false, error: result.error };
      setData((current) => ({
        ...current,
        ...more?.(parsed.data, id),
        [list]: known
          ? (current[list] ?? []).map((item) =>
              item.id === id ? result.next : item,
            )
          : [...(current[list] ?? []), result.next],
      }));
      return { ok: true, id };
    };
    const changeIdea = (id: string, change: (idea: Idea) => Partial<Idea>) => {
      setData((current) => ({
        ...current,
        ideas: current.ideas?.map((item) =>
          item.id === id ? { ...item, ...change(item) } : item,
        ),
      }));
      return true;
    };
    return {
      sample: true,
      home: "/sample",
      saveWork: async (input) => {
        const list = input.kind === "task" ? "tasks" : "deliverables";
        const record = data[list].find((item) => item.id === input.id);
        if (!record) return { ok: false, error: "not_found" };
        const result = applyChange(
          {
            record,
            project: data.projects.find((item) => item.id === record.project),
            updates: data.updates,
          },
          {
            ...input,
            note: input.note?.trim() ?? "",
            files: input.files ?? [],
            claim: input.claim ?? false,
          },
          { name: userName, email, isAdmin: true },
          new Date(),
          crypto.randomUUID(),
        );
        if ("error" in result) return { ok: false, error: result.error };
        const { next, update } = result;
        setData((current) => ({
          ...current,
          [list]: current[list].map((item) =>
            item.id === input.id ? next : item,
          ),
          updates: update ? [...current.updates, update] : current.updates,
        }));
        return { ok: true };
      },
      saveProject: async (input) =>
        save(
          projectSchema,
          input,
          "projects",
          (value, id) =>
            editProject(
              find(data.projects, input.id),
              value,
              actor,
              new Date(),
              id,
            ),
          (value, project) => ({
            deliverables: [
              ...data.deliverables,
              ...value.deliverables.map((title) => ({
                id: crypto.randomUUID(),
                project,
                title,
                type: "",
                owner: "",
                due: "",
                status: "Not started",
                progress: 0,
                notes: "",
              })),
            ],
          }),
        ),
      saveDeliverable: async (input) =>
        save(deliverableSchema, input, "deliverables", (value, id) =>
          editDeliverable(
            find(data.deliverables, input.id),
            find(data.projects, value.project),
            value,
            actor,
            new Date(),
            id,
          ),
        ),
      saveTask: async (input) =>
        save(taskSchema, input, "tasks", (value, id) =>
          editTask(
            find(data.tasks, input.id),
            find(data.projects, value.project),
            value,
            actor,
            new Date(),
            id,
          ),
        ),
      saveNote: async (input) =>
        save(noteSchema, input, "meetings", (value, id) =>
          editNote(find(data.meetings, input.id), value, actor, new Date(), id),
        ),
      saveSession: async (input) =>
        save(sessionSchema, input, "sessions", (value, id) =>
          editSession(
            find(data.sessions, input.id),
            value,
            actor,
            new Date(),
            id,
          ),
        ),
      saveArticle: async (input) =>
        save(articleSchema, input, "articles", (value, id) =>
          editArticle(
            find(data.articles, input.id),
            value,
            actor,
            new Date(),
            id,
          ),
        ),
      savePartner: async (input) =>
        save(partnerSchema, input, "partners", (value, id) =>
          editPartner(
            find(data.partners, input.id),
            value,
            actor,
            new Date(),
            id,
          ),
        ),
      saveAbout: async (input) => {
        const parsed = aboutSchema.safeParse(input);
        if (!parsed.success) return { ok: false, error: "invalid" };
        setData((current) => ({ ...current, about: parsed.data.text }));
        return { ok: true, id: "about" };
      },
      saveProfile: async (input) => {
        const parsed = profileSchema.safeParse(input);
        if (!parsed.success) return { ok: false, error: "invalid" };
        const person = personKey(parsed.data.person);
        const result = editProfile(
          data.profiles?.find((profile) => profile.person === person),
          parsed.data,
          actor,
          new Date(),
        );
        if ("error" in result) return { ok: false, error: result.error };
        setData((current) => ({
          ...current,
          profiles: [
            ...(current.profiles ?? []).filter(
              (profile) => profile.person !== person,
            ),
            result.next,
          ],
        }));
        return { ok: true, id: person };
      },
      removeRecord: async ({ kind, id }) => {
        const error = checkDelete(data, kind, id, actor);
        if (error) return { ok: false, error };
        const list = {
          project: "projects",
          deliverable: "deliverables",
          task: "tasks",
          note: "meetings",
          session: "sessions",
          article: "articles",
          partner: "partners",
        }[kind] as "projects";
        setData((current) => ({
          ...current,
          [list]: current[list].filter((item) => item.id !== id),
        }));
        return { ok: true, id };
      },
      readNote: async (id) => find(data.meetings, id)?.body ?? "",
      draftNote: async () => ({ ok: false, error: "off" }),
      syncBoard: async (id, rev, elements) => {
        const old = scenes.get(id) ?? { rev: 0, elements: [] };
        const next = elements.length
          ? {
              rev: old.rev + 1,
              elements: mergeScene(old.elements, [...elements], Date.now()),
            }
          : old;
        scenes.set(id, next);
        return next.rev === rev ? null : next;
      },
      saveAvatar: async (seed) => {
        const person = personKey(userName);
        setData((current) => ({ ...current, avatars: [{ person, seed }] }));
        return true;
      },
      saveEvent: async ({ id, email: _, ...input }) => {
        setData((current) => ({
          ...current,
          events: id
            ? current.events?.map((item) =>
                item.id === id ? { ...item, ...input } : item,
              )
            : [
                ...(current.events ?? []),
                {
                  ...input,
                  id: crypto.randomUUID(),
                  by: displayName(userName),
                  byEmail: email,
                },
              ],
        }));
        return true;
      },
      removeEvent: async (id) => {
        setData((current) => ({
          ...current,
          events: current.events?.filter((item) => item.id !== id),
        }));
        return true;
      },
      saveIdea: async ({ id, ...input }) => {
        if (id) changeIdea(id, () => input);
        else
          setData((current) => ({
            ...current,
            ideas: [
              ...(current.ideas ?? []),
              {
                ...input,
                id: crypto.randomUUID(),
                likes: {},
                by: displayName(userName),
                byEmail: email,
                createdAt: new Date().toISOString(),
              },
            ],
          }));
        return true;
      },
      removeIdea: async (id) => {
        setData((current) => ({
          ...current,
          ideas: current.ideas?.filter((item) => item.id !== id),
        }));
        return true;
      },
      moveIdea: async ({ id, x, y }) => changeIdea(id, () => ({ x, y })),
      likeIdea: async ({ id, liked }) =>
        changeIdea(id, (idea) => {
          const { [personKey(userName)]: _, ...others } = idea.likes;
          return {
            likes: liked ? { ...others, [personKey(userName)]: true } : others,
          };
        }),
      // The sample shows example summaries and never calls the AI.
      summarise: async () => "off",
      // The file never leaves the browser; only its name is shown.
      upload: async (file, kind = "attachment") => {
        if (file.size > uploadLimits[kind]) throw new Error("too_large");
        return { name: file.name, url: "https://example.org/sample" };
      },
    };
  }, [data, userName, scenes]);

  return (
    <HubActionsProvider value={actions}>
      <Dashboard
        data={data}
        today={today}
        userName={userName}
        userEmail={email}
        isAdmin
      />
    </HubActionsProvider>
  );
}
