import "server-only";

import { randomUUID } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  GetCommand,
  PutCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import type { z } from "zod";
import { dynamo, dynamoTable } from "@/lib/aws";
import { loadAwsHubData } from "@/lib/aws-data";
import type { Article, BoardSession, Partner, Profile } from "@/lib/data";
import { notifyAssigned, notifyReviewers } from "@/lib/notify";
import { displayName, personKey, samePerson } from "@/lib/people";
import {
  type articleSchema,
  checkDelete,
  type Deliverable,
  type deliverableSchema,
  type Edit,
  editArticle,
  editDeliverable,
  editNote,
  editPartner,
  editProfile,
  editProject,
  editSession,
  editTask,
  type Note,
  type noteSchema,
  type Project,
  type partnerSchema,
  type profileSchema,
  type projectSchema,
  type RecordError,
  type RecordKind,
  type Saved,
  type sessionSchema,
  type Task,
  type taskSchema,
} from "@/lib/records";
import { mergeScene, type Scene, type SceneElement } from "@/lib/scene";
import { change, get } from "@/lib/team-write";
import type { Actor } from "@/lib/work";

const prefixes: Record<RecordKind, string> = {
  project: "PROJECT",
  deliverable: "DELIVERABLE",
  task: "TASK",
  note: "NOTE",
  session: "SESSION",
  article: "ARTICLE",
  partner: "PARTNER",
};
const no = (error: RecordError): Saved => ({ ok: false, error });

/** Creates or edits one record. `mustExist` refuses to revive a deleted one. */
async function write<T>(
  sk: string,
  id: string,
  mustExist: boolean,
  edit: (before: T | undefined) => Edit<T>,
): Promise<Saved> {
  let error: RecordError = "changed_elsewhere";
  const ok = await change<T & { archivedAt?: string }>(sk, (before) => {
    if (mustExist && (!before || before.archivedAt)) {
      error = "not_found";
      return null;
    }
    const result = edit(before);
    if ("error" in result) {
      error = result.error;
      return null;
    }
    error = "changed_elsewhere";
    return result.next as T & { archivedAt?: string };
  });
  return ok ? { ok: true, id } : no(error);
}

const live = async <T>(sk: string): Promise<T | undefined> => {
  const record = await get<T & { archivedAt?: string }>(sk);
  return record?.archivedAt ? undefined : record;
};

export async function saveProject(
  input: z.output<typeof projectSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  const now = new Date();
  if (input.id)
    return write<Project>(`PROJECT#${id}`, id, true, (before) =>
      editProject(before, input, actor, now, id),
    );

  const made = editProject(undefined, input, actor, now, id);
  if ("error" in made) return no(made.error);
  const items: Array<[string, unknown]> = [[`PROJECT#${id}`, made.next]];
  for (const title of input.deliverables) {
    const deliverableId = randomUUID();
    const first = editDeliverable(
      undefined,
      made.next,
      { project: id, title, type: "", owner: "", due: "", budget: "" },
      actor,
      now,
      deliverableId,
    );
    if ("error" in first) return no(first.error);
    items.push([`DELIVERABLE#${deliverableId}`, first.next]);
  }
  await dynamo.send(
    new TransactWriteCommand({
      TransactItems: items.map(([SK, data]) => ({
        Put: { TableName: dynamoTable, Item: { PK: "DATA", SK, data } },
      })),
    }),
  );
  return { ok: true, id };
}

export async function saveDeliverable(
  input: z.output<typeof deliverableSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  const sk = `DELIVERABLE#${id}`;
  const before = input.id ? await live<Deliverable>(sk) : undefined;
  if (input.id && !before) return no("not_found");
  // A deliverable stays in its project; its tasks belong there too.
  const projectId = before?.project ?? input.project;
  const project = await live<Project>(`PROJECT#${projectId}`);
  const saved = await write<Deliverable>(sk, id, Boolean(input.id), (current) =>
    editDeliverable(current, project, input, actor, new Date(), id),
  );
  if (saved.ok && input.owner && !samePerson(before?.owner, input.owner))
    await notifyAssigned({
      kind: "deliverable",
      id,
      title: input.title,
      owner: input.owner,
      due: input.due,
      assignedBy: actor.name,
    });
  return saved;
}

export async function saveTask(
  input: z.output<typeof taskSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  const sk = `TASK#${id}`;
  const [before, deliverable] = await Promise.all([
    input.id ? live<Task>(sk) : undefined,
    input.deliverable
      ? live<Deliverable>(`DELIVERABLE#${input.deliverable}`)
      : undefined,
  ]);
  if (input.id && !before) return no("not_found");
  if (input.deliverable && !deliverable) return no("not_found");
  const fields = { ...input, project: deliverable?.project ?? input.project };
  const [current, target] = await Promise.all(
    [before?.project, fields.project].map((project) =>
      project ? live<Project>(`PROJECT#${project}`) : undefined,
    ),
  );
  if (fields.project && !target) return no("not_found");
  const saved = await write<Task>(sk, id, Boolean(input.id), (record) =>
    editTask(record, current, fields, actor, new Date(), id),
  );
  if (saved.ok) {
    const had = [before?.owner, ...(before?.helpers ?? [])];
    const added = [fields.owner, ...fields.helpers].filter(
      (name, index, all) =>
        name &&
        !had.some((old) => samePerson(old, name)) &&
        all.findIndex((other) => samePerson(other, name)) === index,
    );
    await Promise.all(
      added.map((owner) =>
        notifyAssigned({
          kind: "task",
          id,
          title: fields.title,
          owner,
          due: fields.due,
          assignedBy: actor.name,
        }),
      ),
    );
  }
  return saved;
}

export async function saveNote(
  input: z.output<typeof noteSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  return write<Note>(`NOTE#${id}`, id, Boolean(input.id), (before) =>
    editNote(before, input, actor, new Date(), id),
  );
}

export const readNote = (id: string) => live<Note>(`NOTE#${id}`);

export async function saveProfile(
  input: z.output<typeof profileSchema>,
  actor: Actor,
): Promise<Saved> {
  const key = personKey(input.person);
  return write<Profile>(`PROFILE#${key}`, key, false, (before) =>
    editProfile(before, input, actor, new Date()),
  );
}

export async function saveSession(
  input: z.output<typeof sessionSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  return write<BoardSession>(`SESSION#${id}`, id, Boolean(input.id), (before) =>
    editSession(before, input, actor, new Date(), id),
  );
}

export async function saveArticle(
  input: z.output<typeof articleSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  let asked: string[] = [];
  const saved = await write<Article>(
    `ARTICLE#${id}`,
    id,
    Boolean(input.id),
    (before) => {
      asked = input.reviewers.filter(
        (name) => !before?.reviewers.some((old) => samePerson(old, name)),
      );
      return editArticle(before, input, actor, new Date(), id);
    },
  );
  if (saved.ok && asked.length)
    await notifyReviewers({ ...input, id, reviewers: asked, by: actor.name });
  return saved;
}

export async function savePartner(
  input: z.output<typeof partnerSchema>,
  actor: Actor,
): Promise<Saved> {
  const id = input.id ?? randomUUID();
  return write<Partner>(`PARTNER#${id}`, id, Boolean(input.id), (before) =>
    editPartner(before, input, actor, new Date(), id),
  );
}

export async function saveAbout(
  { text }: { text: string },
  actor: Actor,
): Promise<Saved> {
  if (!actor.isAdmin) return no("not_allowed");
  return write<object>("ABOUT#group", "about", false, () => ({
    next: {
      text,
      updatedAt: new Date().toISOString(),
      updatedBy: displayName(actor.name),
    },
  }));
}

/** Hides a record from the hub. It stays in the database and can come back. */
export async function archiveRecord(
  { kind, id }: { kind: RecordKind; id: string },
  actor: Actor,
): Promise<Saved> {
  const problem = checkDelete(await loadAwsHubData(), kind, id, actor);
  if (problem) return no(problem);
  return write<object>(`${prefixes[kind]}#${id}`, id, true, (before) => ({
    next: {
      ...before,
      archivedAt: new Date().toISOString(),
      archivedBy: displayName(actor.name),
    },
  }));
}

/** Drawings can grow large, so they are zipped and kept out of page loads. */
async function readScene(id: string): Promise<Scene> {
  const { Item } = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK: "BOARD", SK: id },
      ConsistentRead: true,
    }),
  );
  return Item
    ? {
        rev: Item.rev,
        elements: JSON.parse(gunzipSync(Item.scene).toString("utf8")),
      }
    : { rev: 0, elements: [] };
}

/** DynamoDB allows 400 KB for one record. */
const MAX_SCENE = 380_000;

/** Adds someone's changes to a drawing and returns the joined result. */
export async function syncScene(
  id: string,
  incoming: SceneElement[],
  actor: Actor,
): Promise<Scene | "not_found" | "too_large" | "busy"> {
  const session = await live<BoardSession>(`SESSION#${id}`);
  if (!session) return "not_found";
  if (!incoming.length) return readScene(id);

  for (let attempt = 0; attempt < 6; attempt++) {
    const saved = await readScene(id);
    const now = Date.now();
    const elements = mergeScene(saved.elements, incoming, now);
    const scene = gzipSync(JSON.stringify(elements));
    if (scene.length > MAX_SCENE) return "too_large";
    const rev = saved.rev + 1;
    try {
      await dynamo.send(
        new PutCommand({
          TableName: dynamoTable,
          Item: { PK: "BOARD", SK: id, rev, scene },
          ...(saved.rev
            ? {
                ConditionExpression: "#rev = :rev",
                ExpressionAttributeNames: { "#rev": "rev" },
                ExpressionAttributeValues: { ":rev": saved.rev },
              }
            : { ConditionExpression: "attribute_not_exists(PK)" }),
        }),
      );
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.name !== "ConditionalCheckFailedException"
      )
        throw error;
      await new Promise((done) => setTimeout(done, Math.random() * 120));
      continue;
    }
    const me = displayName(actor.name);
    if (
      !session.people.some((person) => samePerson(person, me)) ||
      now - Date.parse(session.updatedAt) > 60_000
    )
      await change<BoardSession>(`SESSION#${id}`, (before) =>
        before
          ? {
              ...before,
              updatedAt: new Date(now).toISOString(),
              people: before.people.some((person) => samePerson(person, me))
                ? before.people
                : [...before.people, me],
            }
          : null,
      );
    return { rev, elements };
  }
  return "busy";
}
