import "server-only";

import { randomUUID } from "node:crypto";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";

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
        },
      },
    }),
  );
}

export async function addTeamMember(name: string) {
  const current = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK: "CONFIG", SK: "TEAM" },
    }),
  );
  const members = current.Item?.data?.team?.members ?? [];
  const nextMembers = Array.from(new Set([...members, name]));

  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "CONFIG",
        SK: "TEAM",
        data: { team: { members: nextMembers } },
      },
    }),
  );
}
