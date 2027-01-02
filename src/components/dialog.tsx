"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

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
  /** Asks before closing, for forms with unsaved input. */
  guard?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const close = () => {
    if (!guard || window.confirm("Close without saving your changes?"))
      onClose();
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={(event) => {
        // A file picker inside the window also sends this event.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} rounded-3xl bg-[var(--surface)] px-6 pb-6 text-[var(--text)] backdrop:bg-black/40`}
    >
      <div className="sticky top-0 z-10 -mx-6 mb-6 flex items-center justify-between gap-4 bg-[var(--field)] px-6 py-4 text-white">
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
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/15 focus-visible:outline-white!"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
