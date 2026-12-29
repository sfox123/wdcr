import "server-only";

import { randomUUID } from "node:crypto";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import { withMember } from "@/lib/team";

export type ProjectInput = {
  name: string;
  description: string;
  status: "Planned" | "Active" | "On hold" | "Completed";
  startsOn?: string;
  endsOn?: string;
  reporting:
    | "Weekly"
    | "Fortnightly"
    | "Monthly"
    | "Quarterly"
    | "Six-monthly"
    | "Annual"
    | "None";
  leadName: string;
  creatorName: string;
  creatorEmail: string;
};

export async function addProject(input: ProjectInput) {
  const id = randomUUID();
  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `PROJECT#${id}`,
        data: {
          id,
          name: input.name,
          description: input.description,
          status: input.status,
          start: input.startsOn || "",
          end: input.endsOn || "",
          reporting: input.reporting,
          nextReport: "",
          lead: input.leadName,
          creator: input.creatorName,
          creatorEmail: input.creatorEmail,
        },
      },
    }),
  );
}

/** False if that person is already on the team. */
export async function addTeamMember(name: string): Promise<boolean> {
  const current = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK: "CONFIG", SK: "TEAM" },
    }),
  );
  const saved = current.Item?.data;
  const members = withMember(saved?.team?.members, name);
  if (!members) return false;

  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "CONFIG",
        SK: "TEAM",
        data: { ...saved, team: { ...saved?.team, members } },
      },
      // Two administrators adding people at once must not lose a name.
      ...(saved
        ? {
            ConditionExpression: "#data = :before",
            ExpressionAttributeNames: { "#data": "data" },
            ExpressionAttributeValues: { ":before": saved },
          }
        : { ConditionExpression: "attribute_not_exists(PK)" }),
    }),
  );
  return true;
}

export async function addTask(input: {
  title: string;
  projectId?: string;
  ownerName: string;
  ownerEmail?: string;
  dueOn?: string;
  creatorName: string;
  creatorEmail: string;
}): Promise<string> {
  const id = randomUUID();
  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `TASK#${id}`,
        data: {
          id,
          title: input.title,
          project: input.projectId || "",
          owner: input.ownerName,
          ownerEmail: input.ownerEmail || "",
          due: input.dueOn || "",
          status: input.ownerName ? "assigned" : "open",
          creatorName: input.creatorName,
          creatorEmail: input.creatorEmail,
          archivedAt: "",
          createdAt: new Date().toISOString(),
        },
      },
    }),
  );
  return id;
}

export async function addDeliverable(input: {
  title: string;
  projectId: string;
  type: string;
  ownerName: string;
  ownerEmail?: string;
  dueOn?: string;
  notes: string;
  creatorName: string;
  creatorEmail: string;
}): Promise<string> {
  const id = randomUUID();
  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `DELIVERABLE#${id}`,
        data: {
          id,
          project: input.projectId,
          title: input.title,
          type: input.type,
          owner: input.ownerName,
          ownerEmail: input.ownerEmail || "",
          due: input.dueOn || "",
          status: "Not started",
          progress: 0,
          notes: input.notes,
          creatorName: input.creatorName,
          creatorEmail: input.creatorEmail,
          createdAt: new Date().toISOString(),
        },
      },
    }),
  );
  return id;
}

export async function addNote(input: {
  title: string;
  projectId?: string;
  heldOn: string;
  kind: string;
  place: string;
  withWhom: string;
  body: string;
  summary: string;
  authorName: string;
  authorEmail: string;
  attachmentKey?: string;
  attachmentName?: string;
}) {
  const id = randomUUID();
  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `NOTE#${id}`,
        data: {
          id,
          title: input.title,
          project: input.projectId || "",
          heldOn: input.heldOn,
          kind: input.kind,
          source: input.place,
          with: input.withWhom,
          date: input.heldOn,
          summary: input.summary,
          body: input.body,
          authorName: input.authorName,
          authorEmail: input.authorEmail,
          attachmentKey: input.attachmentKey || "",
          attachmentName: input.attachmentName || "",
          createdAt: new Date().toISOString(),
        },
      },
    }),
  );
}

export async function saveAvatar(person: string, seed: number) {
  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `AVATAR#${person}`,
        data: { person, seed },
      },
    }),
  );
}
