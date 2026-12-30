"use client";

import { createContext, useContext } from "react";
import { saveAvatarAction } from "@/app/profile-actions";
import {
  likeIdeaAction,
  moveIdeaAction,
  removeEventAction,
  removeIdeaAction,
  saveEventAction,
  saveIdeaAction,
  summariseAction,
} from "@/app/team-actions";
import { saveWorkAction } from "@/app/work-actions";
import type { WorkFile } from "@/lib/work";

async function upload(file: File): Promise<WorkFile> {
  const contentType = file.type || "application/octet-stream";
  const response = await fetch("/api/files/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, contentType }),
  });
  if (!response.ok) throw new Error("upload_url_failed");
  const { url, key } = (await response.json()) as { url: string; key: string };
  const put = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!put.ok) throw new Error("upload_failed");
  return { name: file.name, key };
}

const live = {
  /** True on the sample page, where nothing is stored. */
  sample: false,
  home: "/",
  saveWork: saveWorkAction,
  saveAvatar: saveAvatarAction,
  saveEvent: saveEventAction,
  removeEvent: removeEventAction,
  saveIdea: saveIdeaAction,
  removeIdea: removeIdeaAction,
  moveIdea: moveIdeaAction,
  likeIdea: likeIdeaAction,
  summarise: summariseAction,
  upload,
};
export type HubActions = typeof live;

const Actions = createContext<HubActions>(live);
export const HubActionsProvider = Actions.Provider;
export const useHubActions = () => useContext(Actions);
