import type { WorkFile } from "@/lib/work";

export const fileHref = (file: WorkFile) =>
  file.key
    ? `/api/files/download?key=${encodeURIComponent(file.key)}`
    : file.url?.startsWith("https://")
      ? file.url
      : undefined;
