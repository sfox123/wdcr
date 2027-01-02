import type { KeyboardEvent } from "react";

/** Plays the closing movement of a `.modal`, then runs `done` once. */
export async function closeDialog(
  dialog: HTMLDialogElement | null,
  done: () => void,
) {
  if (dialog?.dataset.closing !== undefined) return;
  if (dialog) {
    dialog.dataset.closing = "";
    // Empty when the person prefers reduced motion, so it closes at once.
    await Promise.allSettled(
      dialog.getAnimations().map((animation) => animation.finished),
    );
  }
  done();
}

/**
 * Handles Escape before the browser does. Left alone, Chrome closes a window
 * on the second press without asking, and unsaved text would be lost.
 */
export const onEscape =
  (close: () => void) => (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // A window opened from this one handles its own key.
    if ((event.target as Element).closest("dialog") !== event.currentTarget)
      return;
    event.preventDefault();
    close();
  };
