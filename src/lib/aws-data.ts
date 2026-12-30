import "server-only";

import { GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { HubExport } from "@/lib/data";
import { startingTeam } from "@/lib/team";

async function queryPrefix(prefix: string) {
  const response = await dynamo.send(
    new QueryCommand({
      TableName: dynamoTable,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
      ExpressionAttributeValues: {
        ":pk": "DATA",
        ":prefix": prefix,
      },
    }),
  );

  // Deleted events and ideas stay as empty records.
  return (response.Items ?? []).map((item) => item.data).filter(Boolean);
}

export async function loadAwsHubData(): Promise<HubExport> {
  const [
    meta,
    team,
    projects,
    deliverables,
    updates,
    meetings,
    tasks,
    approvals,
    avatars,
    events,
    ideas,
    summaries,
  ] = await Promise.all([
    dynamo.send(
      new GetCommand({
        TableName: dynamoTable,
        Key: { PK: "META", SK: "EXPORT" },
      }),
    ),
    dynamo.send(
      new GetCommand({
        TableName: dynamoTable,
        Key: { PK: "CONFIG", SK: "TEAM" },
      }),
    ),
    queryPrefix("PROJECT#"),
    queryPrefix("DELIVERABLE#"),
    queryPrefix("UPDATE#"),
    queryPrefix("NOTE#"),
    queryPrefix("TASK#"),
    queryPrefix("APPROVAL#"),
    queryPrefix("AVATAR#"),
    queryPrefix("EVENT#"),
    queryPrefix("IDEA#"),
    queryPrefix("SUMMARY#"),
  ]);

  return {
    exportedOn: meta.Item?.data?.exportedOn ?? "",
    config:
      team.Item?.data ??
      ({ team: { members: startingTeam } } as HubExport["config"]),
    projects: projects as HubExport["projects"],
    deliverables: deliverables as HubExport["deliverables"],
    updates: updates as HubExport["updates"],
    meetings: meetings as HubExport["meetings"],
    tasks: tasks as HubExport["tasks"],
    approvals: approvals as HubExport["approvals"],
    avatars: avatars as HubExport["avatars"],
    events: events as HubExport["events"],
    ideas: ideas as HubExport["ideas"],
    summaries: summaries as HubExport["summaries"],
  };
}
