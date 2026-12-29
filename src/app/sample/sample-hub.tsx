"use client";

import { useMemo, useState } from "react";
import { Dashboard, type View } from "@/components/dashboard";
import { type HubActions, HubActionsProvider } from "@/components/hub-actions";
import type { HubExport } from "@/lib/data";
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

  const actions = useMemo<HubActions>(
    () => ({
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
      // The file never leaves the browser; only its name is shown.
      upload: async (file) => ({
        name: file.name,
        url: "https://example.org/sample",
      }),
    }),
    [data, userName],
  );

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
