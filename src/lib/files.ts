const MB = 1024 * 1024;

/** Bigger files stay in SharePoint or OneDrive and are added as a link. */
export const uploadLimits = {
  attachment: 5 * MB,
  /** Sound from about an hour and three quarters of a meeting. */
  recording: 25 * MB,
};
export type UploadKind = keyof typeof uploadLimits;

export const uploadHint =
  "Up to 5 MB. For anything bigger, paste a SharePoint or OneDrive link.";
export const tooLarge =
  "This file is over 5 MB. Put it on SharePoint or OneDrive and paste the link instead.";
