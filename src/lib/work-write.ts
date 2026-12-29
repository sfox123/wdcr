import "server-only";

import { randomUUID } from "node:crypto";
import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { HubExport } from "@/lib/data";
import { colomboDay } from "@/lib/dates";
import { displayName } from "@/lib/people";
import {
  type Actor,
  canEdit,
  checkMove,
  type Stage,
  stageLabel,
  toWorkItem,
  type WorkError,
  type WorkFile,
  type WorkKind,
} from "@/lib/work";

const deliverableStatus: Record<Stage, string> = {
  pending: "Not started",
  doing: "In progress",
  blocked: "In progress",
  review: "Ready for approval",
  done: "Done",
};

const taskStatus: Record<Stage, HubExport["tasks"][number]["status"]> = {
  pending: "assigned",
  doing: "doing",
  blocked: "blocked",
  review: "submitted",
  done: "done",
};

export type WorkChange = {
  kind: WorkKind;
  id: string;
  stage?: Stage;
  note: string;
  progress?: number;
  content?: string;
  files: WorkFile[];
  claim: boolean;
};

async function getData(sk: string) {
  const result = await dynamo.send(
    new GetCommand({ TableName: dynamoTable, Key: { PK: "DATA", SK: sk } }),
  );
  return result.Item?.data;
}

async function getUpdates(): Promise<HubExport["updates"]> {
  const result = await dynamo.send(
    new QueryCommand({
      TableName: dynamoTable,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: { ":pk": "DATA", ":sk": "UPDATE#" },
    }),
  );
  return (result.Items ?? []).map((item) => item.data);
}

/** Saves the item and its history entry together, or neither. */
export async function saveWork(
  change: WorkChange,
  actor: Actor,
): Promise<WorkError | null> {
  const sk = `${change.kind === "task" ? "TASK" : "DELIVERABLE"}#${change.id}`;
  const [record, updates] = await Promise.all([getData(sk), getUpdates()]);
  if (!record) return "not_found";
  const project = record.project
    ? await getData(`PROJECT#${record.project}`)
    : undefined;
  const item = toWorkItem({ kind: change.kind, record }, project, updates);

  const stage = change.stage ?? item.stage;
  const error = checkMove(item, stage, actor, {
    note: change.note,
    hasFile: change.files.length > 0,
  });
  if (error) return error;
  if (
    (change.content !== undefined || change.progress !== undefined) &&
    !canEdit(item, actor)
  )
    return "not_allowed";

  const now = new Date();
  const moved = stage !== item.stage;
  const next = { ...record };
  const starts = moved && ["doing", "blocked", "review"].includes(stage);
  const claims = !item.owner && (change.claim || starts);
  if (claims) {
    next.owner = displayName(actor.name);
    next.ownerEmail = actor.email;
  }
  if (change.content !== undefined) next.notes = change.content;
  if (change.progress !== undefined) next.progress = change.progress;
  if (moved || (claims && change.kind === "task")) {
    next.status =
      change.kind === "task"
        ? stage === "pending" && !next.owner
          ? "open"
          : taskStatus[stage]
        : deliverableStatus[stage];
  }
  if (moved) {
    next.blockedReason = stage === "blocked" ? change.note : "";
    if (stage === "review") next.submittedAt = now.toISOString();
    next.approvedAt = stage === "done" ? now.toISOString() : "";
    next.approvedBy = stage === "done" ? displayName(actor.name) : "";
  }

  const history = moved || change.note || change.files.length || claims;
  const update = {
    id: randomUUID(),
    deliverable: change.kind === "deliverable" ? change.id : "",
    task: change.kind === "task" ? change.id : "",
    project: record.project ?? "",
    by: displayName(actor.name),
    date: colomboDay(now),
    createdAt: now.toISOString(),
    note: change.note || (claims && !moved ? "Took this on" : ""),
    progress: next.progress ?? 0,
    status: moved ? `${stageLabel(item.stage)} → ${stageLabel(stage)}` : "",
    files: change.files,
  };

  try {
    await dynamo.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: dynamoTable,
              Item: { PK: "DATA", SK: sk, data: next },
              ConditionExpression: "#data = :before",
              ExpressionAttributeNames: { "#data": "data" },
              ExpressionAttributeValues: { ":before": record },
            },
          },
          ...(history
            ? [
                {
                  Put: {
                    TableName: dynamoTable,
                    Item: {
                      PK: "DATA",
                      SK: `UPDATE#${update.id}`,
                      data: update,
                    },
                  },
                },
              ]
            : []),
        ],
      }),
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === "TransactionCanceledException"
    ) {
      return "changed_elsewhere";
    }
    throw error;
  }
  return null;
}
