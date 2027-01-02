"use client";

import { LogOut, Moon, Settings, Shuffle, Sun, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Face, useAvatarSeed } from "@/components/avatar";
import { useHubActions } from "@/components/hub-actions";
import { randomSeed } from "@/lib/avatar";
import { closeDialog, onEscape } from "@/lib/close-dialog";

const randomFaces = () =>
  Array.from({ length: 11 }, (_, index) =>
    randomSeed(index < 8 ? "male" : "female"),
  );

export function ProfileDialog({
  name,
  email,
  isAdmin,
  theme,
  onTheme,
  onClose,
}: {
  name: string;
  email: string;
  isAdmin: boolean;
  theme: "light" | "dark";
  onTheme: () => void;
  onClose: () => void;
}) {
  const { saveAvatar } = useHubActions();
  const dialog = useRef<HTMLDialogElement>(null);
  const current = useAvatarSeed(name);
  const [picked, setPicked] = useState(current);
  // Opened by a click, so this never runs on the server.
  const [faces, setFaces] = useState(randomFaces);
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="profile-name"
      onKeyDown={onEscape(() => closeDialog(dialog.current, onClose))}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        closeDialog(dialog.current, onClose);
      }}
      className="modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl bg-[var(--surface)] text-[var(--text)] open:flex open:flex-col"
    >
      <div className="relative min-h-0 overflow-y-auto overscroll-contain p-6">
        <div className="flex items-center gap-4">
          <Face seed={picked} size={72} />
          <div className="min-w-0 flex-1">
            <h2 id="profile-name" className="heading text-xl font-semibold">
              {name}
            </h2>
            <p className="truncate text-sm text-[var(--muted)]">{email}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => closeDialog(dialog.current, onClose)}
            className="icon-button self-start"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <h3 className="font-semibold">Choose your avatar</h3>
          <button
            type="button"
            onClick={() => setFaces(randomFaces())}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--sunk)] px-4 py-2 text-sm font-semibold"
          >
            <Shuffle size={16} aria-hidden="true" />
            Shuffle
          </button>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3">
          {[current, ...faces].map((seed, index) => (
            <button
              key={`${seed}-${index === 0 ? "current" : "new"}`}
              type="button"
              aria-label={index === 0 ? "Current avatar" : `Avatar ${index}`}
              aria-pressed={picked === seed}
              onClick={() => setPicked(seed)}
              className={`cursor-pointer justify-self-center rounded-full p-1 ring-2 ${picked === seed ? "ring-[var(--accent)]" : "ring-transparent"}`}
            >
              <Face seed={seed} size={64} />
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={saving || picked === current}
          onClick={() =>
            startSaving(async () => {
              const ok = await saveAvatar(picked).catch(() => false);
              setMessage(
                ok ? "Avatar saved." : "That did not save. Please try again.",
              );
            })
          }
          className="button mt-5 w-full bg-[var(--accent)] text-[var(--on-accent)]"
        >
          {saving ? "Saving…" : "Save avatar"}
        </button>
        <p role="status" className="mt-2 text-center text-sm font-semibold">
          {message}
        </p>

        <div className="mt-3 grid gap-1 border-t border-[var(--line)] pt-3">
          <button type="button" onClick={onTheme} className="menu-row">
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
          {isAdmin ? (
            <a href="/admin" className="menu-row">
              <Settings size={18} aria-hidden="true" />
              Admin
            </a>
          ) : null}
          <a href="/signout" className="menu-row">
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </a>
        </div>
      </div>
    </dialog>
  );
}
