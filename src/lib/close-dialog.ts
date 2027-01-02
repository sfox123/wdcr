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
