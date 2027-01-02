import "server-only";

import { randomUUID } from "node:crypto";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { Idea, Summary, TeamEvent } from "@/lib/data";
import { notifyEvent } from "@/lib/notify";
import { displayName, personKey } from "@/lib/people";
import { canManage, type EventInput, type IdeaInput } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const AI_RUNS_PER_DAY = 30;

export async function get<T>(SK: string, PK = "DATA"): Promise<T | undefined> {
  const result = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK, SK },
      ConsistentRead: true,
    }),
  );
  return result.Item?.data ?? undefined;
}

export const put = (sk: string, data: unknown) =>
  dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: { PK: "DATA", SK: sk, data },
    }),
  );

/**
 * Reads, edits and writes back one record, and starts again if someone else
 * changed it in between, so people working together never undo each other.
 * The hub's AWS user may read and put items but not update or delete them.
 */
export async function change<T>(
  SK: string,
  edit: (before: T | undefined) => T | null,
  PK = "DATA",
): Promise<boolean> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const before = await get<T>(SK, PK);
    const next = edit(before);
    if (!next) return false;
    try {
      await dynamo.send(
        new PutCommand({
          TableName: dynamoTable,
          Item: { PK, SK, data: next },
          ...(before
            ? {
                ConditionExpression: "#data = :before",
                ExpressionAttributeNames: { "#data": "data" },
                ExpressionAttributeValues: { ":before": before },
              }
            : { ConditionExpression: "attribute_not_exists(PK)" }),
        }),
      );
      return true;
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.name !== "ConditionalCheckFailedException"
      ) {
        throw error;
      }
      await new Promise((done) => setTimeout(done, Math.random() * 80));
    }
  }
  return false;
}

/** False if it no longer exists or this person may not change it. */
async function managed<T extends { byEmail: string }>(
  sk: string,
  actor: Actor,
) {
  const item = await get<T>(sk);
  return item && canManage(item, actor) ? item : null;
}

export async function saveEvent(
  { email = "nobody", ...input }: EventInput,
  actor: Actor,
) {
  const id = await storeEvent(input, actor);
  if (!id) return false;
  if (email !== "nobody")
    await notifyEvent({ ...input, id }, email, actor.name);
  return true;
}

/** The event's id, or null if this person may not change it. */
async function storeEvent(
  { id, ...input }: Omit<EventInput, "email">,
  actor: Actor,
): Promise<string | null> {
  if (!id) {
    const event: TeamEvent = {
      ...input,
      id: randomUUID(),
      by: displayName(actor.name),
      byEmail: actor.email,
    };
    await put(`EVENT#${event.id}`, event);
    return event.id;
  }
  const old = await managed<TeamEvent>(`EVENT#${id}`, actor);
  if (!old) return null;
  await put(`EVENT#${id}`, { ...old, ...input });
  return id;
}

export async function removeItem(
  kind: "EVENT" | "IDEA",
  id: string,
  actor: Actor,
) {
  const sk = `${kind}#${id}`;
  if (!(await managed(sk, actor))) return false;
  // An emptied record is skipped when the hub loads its data.
  await put(sk, null);
  return true;
}

const changeIdea = (id: string, edit: (idea: Idea) => Idea | null) =>
  change<Idea>(`IDEA#${id}`, (idea) => (idea ? edit(idea) : null));

export async function saveIdea({ id, ...input }: IdeaInput, actor: Actor) {
  if (!id) {
    const idea: Idea = {
      ...input,
      id: randomUUID(),
      likes: {},
      by: displayName(actor.name),
      byEmail: actor.email,
      createdAt: new Date().toISOString(),
    };
    await put(`IDEA#${idea.id}`, idea);
    return true;
  }
  return changeIdea(id, (idea) =>
    canManage(idea, actor)
      ? { ...idea, text: input.text, color: input.color }
      : null,
  );
}

export const moveIdea = (id: string, x: number, y: number) =>
  changeIdea(id, (idea) => ({ ...idea, x, y }));

export const likeIdea = (id: string, liked: boolean, actor: Actor) =>
  changeIdea(id, (idea) => {
    const { [personKey(actor.name)]: _, ...others } = idea.likes;
    return {
      ...idea,
      likes: liked ? { ...others, [personKey(actor.name)]: true } : others,
    };
  });

export const saveSummary = (summary: Summary) =>
  put(`SUMMARY#${summary.id}`, summary);

/** Counts one AI run. False once this person has used today's share. */
export const countAiRun = (email: string, day: string) =>
  change<{ runs: number }>(
    `${day}#${email.toLowerCase()}`,
    (count) => {
      const runs = count?.runs ?? 0;
      return runs < AI_RUNS_PER_DAY ? { runs: runs + 1 } : null;
    },
    "AI_RUNS",
  );
