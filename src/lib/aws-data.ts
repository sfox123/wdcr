import "server-only";

import { GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import type { HubExport } from "@/lib/data";
import { leadOf } from "@/lib/people";
import { startingTeam } from "@/lib/team";

/** Every live record of one kind. DynamoDB returns at most 1 MB at a time. */
export async function queryPrefix(prefix: string) {
  // biome-ignore lint/suspicious/noExplicitAny: DynamoDB rows are untyped
  const rows: any[] = [];
  let from: Record<string, unknown> | undefined;
  do {
    const response = await dynamo.send(
      new QueryCommand({
        TableName: dynamoTable,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":pk": "DATA",
          ":prefix": prefix,
        },
        ExclusiveStartKey: from,
      }),
    );
    rows.push(...(response.Items ?? []).map((item) => item.data));
    from = response.LastEvaluatedKey;
  } while (from);

  // Deleted events and ideas are empty; other deleted records are archived.
  return rows.filter((row) => row && !row.archivedAt);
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
    sessions,
    profiles,
    articles,
    partners,
    about,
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
    queryPrefix("SESSION#"),
    queryPrefix("PROFILE#"),
    queryPrefix("ARTICLE#"),
    queryPrefix("PARTNER#"),
    queryPrefix("ABOUT#"),
  ]);

  return {
    exportedOn: meta.Item?.data?.exportedOn ?? "",
    config:
      team.Item?.data ??
      ({ team: { members: startingTeam } } as HubExport["config"]),
    projects: (projects as HubExport["projects"]).map((project) => ({
      ...project,
      lead: leadOf(project),
    })),
    deliverables: deliverables as HubExport["deliverables"],
    updates: updates as HubExport["updates"],
    // Transcripts are long, so the page gets them only when a note is opened.
    meetings: (meetings as HubExport["meetings"]).map(({ body, ...note }) => ({
      ...note,
      hasBody: Boolean(body),
    })),
    tasks: tasks as HubExport["tasks"],
    approvals: approvals as HubExport["approvals"],
    avatars: avatars as HubExport["avatars"],
    events: events as HubExport["events"],
    ideas: ideas as HubExport["ideas"],
    summaries: summaries as HubExport["summaries"],
    sessions: sessions as HubExport["sessions"],
    profiles: profiles as HubExport["profiles"],
    articles: articles as HubExport["articles"],
    partners: partners as HubExport["partners"],
    about: about[0]?.text ?? "",
  };
}
