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

export async function addTask(input: {
  title: string;
  projectId?: string;
  ownerName: string;
  ownerEmail?: string;
  dueOn?: string;
  creatorName: string;
  creatorEmail: string;
}) {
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
}) {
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
          status: "In progress",
          progress: 0,
          notes: input.notes,
          creatorName: input.creatorName,
          creatorEmail: input.creatorEmail,
          createdAt: new Date().toISOString(),
        },
      },
    }),
  );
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

export async function updateTaskStatus(input: {
  taskId: string;
  status: "assigned" | "doing" | "blocked" | "submitted" | "done";
  progress?: number;
  note?: string;
  attachmentName?: string;
  attachmentKey?: string;
  userName: string;
  userEmail: string;
  isAdmin: boolean;
}) {
  const taskResult = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK: "DATA", SK: `TASK#${input.taskId}` },
    }),
  );
  const task = taskResult.Item?.data;
  if (!task) throw new Error("task_not_found");

  if (input.status === "done") {
    let canFinish = input.isAdmin;
    if (!canFinish && task.project) {
      const projectResult = await dynamo.send(
        new GetCommand({
          TableName: dynamoTable,
          Key: {
            PK: "DATA",
            SK: `PROJECT#${task.project}`,
          },
        }),
      );
      canFinish =
        projectResult.Item?.data?.lead === input.userName ||
        projectResult.Item?.data?.creatorEmail === input.userEmail;
    } else if (!task.project) {
      canFinish =
        canFinish ||
        task.creatorEmail === input.userEmail ||
        task.ownerEmail === input.userEmail;
    }
    if (!canFinish) throw new Error("task_finish_not_allowed");
  }

  if (input.status === "assigned" || input.status === "doing") {
    if (task.ownerEmail && task.ownerEmail !== input.userEmail) {
      throw new Error("task_update_not_allowed");
    }
    task.status = input.status;
    task.owner = task.owner || input.userName;
    task.ownerEmail = task.ownerEmail || input.userEmail;
  } else if (input.status === "blocked") {
    if (task.ownerEmail && task.ownerEmail !== input.userEmail) {
      throw new Error("task_update_not_allowed");
    }
    task.status = "blocked";
    task.blockedReason = input.note || "Needs help";
  } else if (input.status === "submitted") {
    if (
      (task.ownerEmail && task.ownerEmail !== input.userEmail) ||
      (task.owner &&
        task.owner !== "Unassigned" &&
        task.owner !== input.userName) ||
      (task.claimedByName && task.claimedByName !== input.userName)
    ) {
      throw new Error("task_submit_not_allowed");
    }
    task.status = "submitted";
    task.submittedAt = new Date().toISOString();
  } else {
    task.status = "done";
    task.approvedAt = new Date().toISOString();
    task.approvedBy = input.userName;
  }

  if (typeof input.progress === "number") {
    task.progress = Math.max(0, Math.min(100, input.progress));
  }
  if (input.note) {
    task.note = input.note;
  }
  if (input.attachmentName) {
    task.attachmentName = input.attachmentName;
  }
  if (input.attachmentKey) {
    task.attachmentKey = input.attachmentKey;
  }

  await dynamo.send(
    new PutCommand({
      TableName: dynamoTable,
      Item: {
        PK: "DATA",
        SK: `TASK#${input.taskId}`,
        data: task,
      },
    }),
  );
}
