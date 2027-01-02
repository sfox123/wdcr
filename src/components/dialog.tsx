"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { askToClose } from "@/components/feedback";
import { closeDialog, onEscape } from "@/lib/close-dialog";

/** A centred window that closes with Escape or the close button. */
export function Dialog({
  title,
  onClose,
  wide = false,
  guard = false,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  wide?: boolean;
  /**
   * Asks before closing, for forms with unsaved input. "touched" asks only
   * once something in the window was typed, picked or pressed.
   */
  guard?: boolean | "touched";
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const touched = useRef(false);
  const touch = () => {
    touched.current = true;
  };
  const close = async () => {
    const unsaved = guard === "touched" ? touched.current : guard;
    if (!unsaved || (await askToClose())) closeDialog(dialog.current, onClose);
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onKeyDown={onEscape(close)}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={(event) => {
        // A file picker inside the window also sends this event.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      className={`modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} overflow-hidden rounded-3xl bg-[var(--surface)] text-[var(--text)] open:flex open:flex-col`}
    >
      <div className="flex shrink-0 items-center justify-between gap-4 bg-[var(--field)] px-6 py-4 text-white">
        <h2
          id="dialog-title"
          className="heading min-w-0 break-words text-xl font-semibold"
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25 focus-visible:outline-white!"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div
        onInput={touch}
        onClickCapture={(event) => {
          if ((event.target as Element).closest("button")) touch();
        }}
        className="relative min-h-0 overflow-y-auto overscroll-contain p-6"
      >
        {children}
      </div>
    </dialog>
  );
}
