import {
  BatchWriteCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "../src/lib/aws";

async function main() {
  let lastKey: Record<string, unknown> | undefined;
  let deleted = 0;

  do {
    const scan = await dynamo.send(
      new ScanCommand({
        TableName: dynamoTable,
        ExclusiveStartKey: lastKey,
        ProjectionExpression: "PK, SK",
      }),
    );

    const items = scan.Items ?? [];
    if (items.length > 0) {
      await dynamo.send(
        new BatchWriteCommand({
          RequestItems: {
            [dynamoTable]: items.map((item) => ({
              DeleteRequest: {
                Key: { PK: item.PK, SK: item.SK },
              },
            })),
          },
        }),
      );
      deleted += items.length;
    }

    lastKey = scan.LastEvaluatedKey;
  } while (lastKey);

  console.log(`Cleared ${deleted} records from ${dynamoTable}.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
