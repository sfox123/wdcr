import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import { dynamo, dynamoTable } from "../src/lib/aws";
import type { HubExport } from "../src/lib/data";

const dryRun = process.argv.includes("--dry-run");
const file = join(process.cwd(), "private", "wdcr-hub-export.json");
const data = JSON.parse(readFileSync(file, "utf8")) as HubExport;

const puts = [
  {
    PK: "META",
    SK: "EXPORT",
    data: { exportedOn: data.exportedOn },
  },
  {
    PK: "CONFIG",
    SK: "TEAM",
    data: data.config,
  },
  ...data.projects.map((item) => ({
    PK: "DATA",
    SK: `PROJECT#${item.id}`,
    data: item,
  })),
  ...data.deliverables.map((item) => ({
    PK: "DATA",
    SK: `DELIVERABLE#${item.id}`,
    data: item,
  })),
  ...data.updates.map((item) => ({
    PK: "DATA",
    SK: `UPDATE#${item.id}`,
    data: item,
  })),
  ...data.meetings.map((item) => ({
    PK: "DATA",
    SK: `NOTE#${item.id}`,
    data: item,
  })),
  ...data.tasks.map((item, index) => ({
    PK: "DATA",
    SK: `TASK#${index}`,
    data: item,
  })),
  ...data.approvals.map((item, index) => ({
    PK: "DATA",
    SK: `APPROVAL#${index}`,
    data: item,
  })),
];

async function main() {
  if (dryRun) {
    console.log(`Dry run: ${puts.length} records would be written.`);
    return;
  }

  for (let index = 0; index < puts.length; index += 25) {
    const batch = puts.slice(index, index + 25);
    await dynamo.send(
      new BatchWriteCommand({
        RequestItems: {
          [dynamoTable]: batch.map((item) => ({
            PutRequest: { Item: item },
          })),
        },
      }),
    );
  }

  console.log(`Imported ${puts.length} records into ${dynamoTable}.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
