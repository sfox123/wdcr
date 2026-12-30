import "server-only";

import { randomUUID } from "node:crypto";
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { Idea, Summary, TeamEvent } from "@/lib/data";
import { displayName, personKey } from "@/lib/people";
import { canManage, type EventInput, type IdeaInput } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const AI_RUNS_PER_DAY = 30;

const key = (sk: string) => ({
  TableName: dynamoTable,
  Key: { PK: "DATA", SK: sk },
});
const isConditionFailure = (error: unknown) =>
  error instanceof Error && error.name === "ConditionalCheckFailedException";

async function get<T>(sk: string): Promise<T | undefined> {
  return (await dynamo.send(new GetCommand(key(sk)))).Item?.data;
}

const put = (sk: string, data: unknown) =>
  dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: { PK: "DATA", SK: sk, data },
    }),
  );

/** False if it no longer exists or this person may not change it. */
async function managed<T extends { byEmail: string }>(
  sk: string,
  actor: Actor,
) {
  const item = await get<T>(sk);
  return item && canManage(item, actor) ? item : null;
}

export async function saveEvent({ id, ...input }: EventInput, actor: Actor) {
  if (!id) {
    const event: TeamEvent = {
      ...input,
      id: randomUUID(),
      by: displayName(actor.name),
      byEmail: actor.email,
    };
    await put(`EVENT#${event.id}`, event);
    return true;
  }
  const old = await managed<TeamEvent>(`EVENT#${id}`, actor);
  if (!old) return false;
  await put(`EVENT#${id}`, { ...old, ...input });
  return true;
}

export async function removeItem(
  kind: "EVENT" | "IDEA",
  id: string,
  actor: Actor,
) {
  const sk = `${kind}#${id}`;
  if (!(await managed(sk, actor))) return false;
  await dynamo.send(new DeleteCommand(key(sk)));
  return true;
}

/** Changes single fields, so people using the whiteboard together never undo each other. */
async function updateIdea(
  id: string,
  UpdateExpression: string,
  names: Record<string, string>,
  values?: Record<string, unknown>,
) {
  try {
    await dynamo.send(
      new UpdateCommand({
        ...key(`IDEA#${id}`),
        UpdateExpression,
        ConditionExpression: "attribute_exists(PK)",
        ExpressionAttributeNames: { "#data": "data", ...names },
        ...(values ? { ExpressionAttributeValues: values } : {}),
      }),
    );
    return true;
  } catch (error) {
    if (isConditionFailure(error)) return false;
    throw error;
  }
}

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
  if (!(await managed(`IDEA#${id}`, actor))) return false;
  return updateIdea(
    id,
    "SET #data.#text = :text, #data.#color = :color",
    { "#text": "text", "#color": "color" },
    { ":text": input.text, ":color": input.color },
  );
}

export const moveIdea = (id: string, x: number, y: number) =>
  updateIdea(
    id,
    "SET #data.#x = :x, #data.#y = :y",
    { "#x": "x", "#y": "y" },
    { ":x": x, ":y": y },
  );

export const likeIdea = (id: string, liked: boolean, actor: Actor) =>
  updateIdea(
    id,
    liked ? "SET #data.#likes.#person = :yes" : "REMOVE #data.#likes.#person",
    { "#likes": "likes", "#person": personKey(actor.name) },
    liked ? { ":yes": true } : undefined,
  );

export const saveSummary = (summary: Summary) =>
  put(`SUMMARY#${summary.id}`, summary);

/** Counts one AI run. False once this person has used today's share. */
export async function countAiRun(email: string, day: string) {
  try {
    await dynamo.send(
      new UpdateCommand({
        TableName: dynamoTable,
        Key: { PK: "AI_RUNS", SK: `${day}#${email.toLowerCase()}` },
        UpdateExpression: "ADD #runs :one",
        ConditionExpression: "attribute_not_exists(#runs) OR #runs < :limit",
        ExpressionAttributeNames: { "#runs": "runs" },
        ExpressionAttributeValues: { ":one": 1, ":limit": AI_RUNS_PER_DAY },
      }),
    );
    return true;
  } catch (error) {
    if (isConditionFailure(error)) return false;
    throw error;
  }
}
