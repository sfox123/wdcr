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
      className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-3xl" : "max-w-lg"} rounded-3xl bg-[var(--surface)] p-6 text-[var(--text)] backdrop:bg-black/40`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2
          id="dialog-title"
          className="heading min-w-0 break-words pt-2 text-xl font-semibold"
        >
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="icon-button shrink-0"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
