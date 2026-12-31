import "server-only";

import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "@/lib/aws";
import { withMember } from "@/lib/team";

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
