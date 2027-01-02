"use client";

import { createContext, useContext } from "react";
import { saveAvatarAction } from "@/app/profile-actions";
import {
  draftNoteAction,
  readNoteAction,
  removeRecordAction,
  saveAboutAction,
  saveArticleAction,
  saveDeliverableAction,
  saveNoteAction,
  savePartnerAction,
  saveProfileAction,
  saveProjectAction,
  saveSessionAction,
  saveTaskAction,
} from "@/app/record-actions";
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
import { type UploadKind, uploadLimits } from "@/lib/files";
import type { Scene, SceneElement } from "@/lib/scene";
import type { WorkFile } from "@/lib/work";

/** Throws "too_large" for a file that belongs on SharePoint instead. */
async function upload(
  file: File,
  kind: UploadKind = "attachment",
): Promise<WorkFile> {
  if (file.size > uploadLimits[kind]) throw new Error("too_large");
  const contentType = file.type || "application/octet-stream";
  const response = await fetch("/api/files/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name.slice(-180),
      contentType,
      size: file.size,
      kind,
    }),
  });
  if (!response.ok) throw new Error("upload_url_failed");
  const { url, key } = (await response.json()) as { url: string; key: string };
  const put = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "x-amz-server-side-encryption": "AES256",
    },
    body: file,
  });
  if (!put.ok) throw new Error("upload_failed");
  return { name: file.name, key };
}

/** Sends changes to a drawing. Null means nothing new since `rev`. */
async function syncBoard(
  id: string,
  rev: number,
  elements: readonly SceneElement[],
): Promise<Scene | null> {
  const response = await fetch(`/api/boards/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rev, elements }),
  });
  if (response.status === 204) return null;
  if (!response.ok)
    throw new Error(response.status === 413 ? "too_large" : "sync_failed");
  return response.json();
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
  saveProject: saveProjectAction,
  saveDeliverable: saveDeliverableAction,
  saveTask: saveTaskAction,
  saveNote: saveNoteAction,
  readNote: readNoteAction,
  draftNote: draftNoteAction,
  saveProfile: saveProfileAction,
  saveSession: saveSessionAction,
  saveArticle: saveArticleAction,
  savePartner: savePartnerAction,
  saveAbout: saveAboutAction,
  removeRecord: removeRecordAction,
  syncBoard,
  upload,
};
export type HubActions = typeof live;

const Actions = createContext<HubActions>(live);
export const HubActionsProvider = Actions.Provider;
export const useHubActions = () => useContext(Actions);
