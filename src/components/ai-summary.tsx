"use client";

import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { useHubActions } from "@/components/hub-actions";
import type { HubExport } from "@/lib/data";
import { colomboDay } from "@/lib/dates";
import { personKey } from "@/lib/people";

const problems = {
  off: "AI summaries are switched off until an administrator adds the key.",
  limit: "You have used today’s 30 summaries. Try again tomorrow.",
  failed: "The summary could not be written. Please try again.",
};

/** The latest AI draft about one project or person, with a button to renew it. */
export function AiSummary({
  data,
  kind,
  subject,
  ready,
}: {
  data: HubExport;
  kind: "project" | "person";
  /** A project id or a person's name. */
  subject: string;
  ready: boolean;
}) {
  const { sample, summarise } = useHubActions();
  const [problem, setProblem] = useState("");
  const [writing, startWriting] = useTransition();
  const id = `${kind}-${kind === "person" ? personKey(subject) : subject}`;
  const saved = data.summaries?.find((item) => item.id === id);

  return (
    <section
      aria-label="AI summary"
      className="mt-4 rounded-2xl bg-[var(--sunk)] p-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <Sparkles
            size={16}
            className="text-[var(--accent)]"
            aria-hidden="true"
          />
          AI summary
        </h3>
        {ready && !sample ? (
          <button
            type="button"
            disabled={writing}
            onClick={() =>
              startWriting(async () => {
                const result = await summarise({ kind, ref: subject }).catch(
                  () => "failed" as const,
                );
                setProblem(result === "ok" ? "" : problems[result]);
              })
            }
            className="cursor-pointer rounded-full bg-[var(--surface)] px-4 py-2 font-semibold text-[var(--accent)] disabled:opacity-60"
          >
            {writing ? "Writing…" : saved ? "Update" : "Write summary"}
          </button>
        ) : null}
      </div>
      {saved ? (
        <>
          <p className="mt-3 whitespace-pre-line leading-6">{saved.text}</p>
          <p className="mt-3 text-xs text-[var(--muted)]">
            {sample
              ? "Example text."
              : `AI draft, ${colomboDay(new Date(saved.createdAt))}. Check it before you share it.`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-[var(--muted)]">
          {ready || sample ? "No summary yet." : problems.off}
        </p>
      )}
      {ready && !sample ? (
        <p className="mt-1 text-xs text-[var(--muted)]">
          Titles, updates and meeting summaries are sent to an AI provider.
        </p>
      ) : null}
      <p role="status" className="mt-1 text-[var(--critical)]">
        {problem}
      </p>
    </section>
  );
}
