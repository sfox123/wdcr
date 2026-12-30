import { isDeepStrictEqual } from "node:util";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Idea } from "./data";

const rows = vi.hoisted(() => new Map<string, unknown>());

vi.mock("server-only", () => ({}));
/** Like the live AWS user: may get and put, nothing else. */
vi.mock("@/lib/aws", () => ({
  dynamoTable: "test",
  dynamo: {
    async send(command: unknown) {
      await new Promise((done) => setTimeout(done, 1));
      if (command instanceof GetCommand) {
        const { PK, SK } = command.input.Key as { PK: string; SK: string };
        const key = `${PK}|${SK}`;
        return rows.has(key) ? { Item: { data: rows.get(key) } } : {};
      }
      if (command instanceof PutCommand) {
        const { Item, ConditionExpression, ExpressionAttributeValues } =
          command.input;
        const key = `${Item?.PK}|${Item?.SK}`;
        const allowed =
          !ConditionExpression ||
          (ConditionExpression === "attribute_not_exists(PK)"
            ? !rows.has(key)
            : isDeepStrictEqual(
                rows.get(key),
                ExpressionAttributeValues?.[":before"],
              ));
        if (!allowed) {
          throw Object.assign(new Error(), {
            name: "ConditionalCheckFailedException",
          });
        }
        rows.set(key, Item?.data);
        return {};
      }
      throw Object.assign(new Error(), { name: "AccessDeniedException" });
    },
  },
}));

import {
  countAiRun,
  likeIdea,
  moveIdea,
  removeItem,
  saveIdea,
} from "./team-write";

const maya = { name: "Maya Fernando", email: "m@example.org", isAdmin: false };
const arun = { name: "Arun Pillai", email: "a@example.org", isAdmin: false };
const idea = () => rows.get("DATA|IDEA#1") as Idea;

beforeEach(() => {
  rows.clear();
  rows.set("DATA|IDEA#1", {
    id: "1",
    text: "Rain songs",
    color: "pink",
    x: 0,
    y: 0,
    likes: {},
    by: maya.name,
    byEmail: maya.email,
    createdAt: "2026-12-30T00:00:00.000Z",
  });
});

describe("whiteboard saves", () => {
  it("keeps everyone's change when they happen together", async () => {
    const saved = await Promise.all([
      moveIdea("1", 50, 60),
      likeIdea("1", true, maya),
      likeIdea("1", true, arun),
    ]);
    expect(saved).toEqual([true, true, true]);
    expect(idea()).toMatchObject({ x: 50, y: 60, text: "Rain songs" });
    expect(Object.keys(idea().likes)).toHaveLength(2);
    await likeIdea("1", false, arun);
    expect(Object.keys(idea().likes)).toEqual(["fernando maya"]);
  });

  it("lets only the author change or delete a note", async () => {
    const input = { id: "1", text: "New", color: "pink", x: 0, y: 0 } as const;
    expect(await saveIdea(input, arun)).toBe(false);
    expect(await removeItem("IDEA", "1", arun)).toBe(false);
    await moveIdea("1", 9, 9);
    expect(await saveIdea(input, maya)).toBe(true);
    expect(idea()).toMatchObject({ text: "New", x: 9, y: 9 });
    expect(await removeItem("IDEA", "1", maya)).toBe(true);
    expect(await moveIdea("1", 5, 5)).toBe(false);
    expect(idea()).toBeNull();
  });

  it("stops AI summaries at the daily limit", async () => {
    for (let i = 0; i < 30; i++) {
      expect(await countAiRun(maya.email, "2026-12-30")).toBe(true);
    }
    expect(await countAiRun(maya.email, "2026-12-30")).toBe(false);
    expect(await countAiRun(arun.email, "2026-12-30")).toBe(true);
  });
});
