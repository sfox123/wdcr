import "server-only";

import { randomUUID } from "node:crypto";
import {
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { HubExport } from "@/lib/data";
import type { Actor, WorkError } from "@/lib/work";
import { applyChange, type WorkChange } from "@/lib/work-change";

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
  const result = applyChange(
    { record, project, updates },
    change,
    actor,
    new Date(),
    randomUUID(),
  );
  if ("error" in result) return result.error;
  const { next, update } = result;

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
          ...(update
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
