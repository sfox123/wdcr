"use client";

import { useMemo, useState } from "react";
import { Dashboard, type View } from "@/components/dashboard";
import { type HubActions, HubActionsProvider } from "@/components/hub-actions";
import type { HubExport, Idea } from "@/lib/data";
import { displayName, personKey } from "@/lib/people";
import { sampleHub } from "@/lib/sample-data";
import { applyChange } from "@/lib/work-change";

const email = "sample@example.org";

/** The real hub on invented data, kept in this browser tab only. */
export function SampleHub({
  today,
  userName,
  initialView,
  initialItem,
}: {
  today: string;
  userName: string;
  initialView?: View;
  initialItem?: string;
}) {
  const [data, setData] = useState<HubExport>(() =>
    sampleHub(today, displayName(userName)),
  );

  const actions = useMemo<HubActions>(() => {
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
      saveAvatar: async (seed) => {
        const person = personKey(userName);
        setData((current) => ({ ...current, avatars: [{ person, seed }] }));
        return true;
      },
      saveEvent: async ({ id, ...input }) => {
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
      upload: async (file) => ({
        name: file.name,
        url: "https://example.org/sample",
      }),
    };
  }, [data, userName]);

  return (
    <HubActionsProvider value={actions}>
      <Dashboard
        data={data}
        today={today}
        userName={userName}
        userEmail={email}
        initialView={initialView}
        initialItem={initialItem}
        isAdmin
      />
    </HubActionsProvider>
  );
}
