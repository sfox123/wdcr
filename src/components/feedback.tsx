"use client";

import { CircleAlert, CircleCheck, Info, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { closeDialog, onEscape } from "@/lib/close-dialog";

type Tone = "ok" | "error" | "info";
type Toast = { id: number; text: string; tone: Tone; leaving?: boolean };
type Question = {
  title: string;
  text?: string;
  /** The button that goes ahead. */
  yes: string;
  /** The button that changes nothing. Left out for a plain notice. */
  no?: string;
  danger?: boolean;
};
type Asked = Question & { id: number; answer: (yes: boolean) => void };

let nextId = 0;
let showToast: ((toast: Toast) => void) | null = null;
let showQuestion: ((asked: Asked) => void) | null = null;

/** A short message that slides in and leaves by itself. */
export function notify(text: string, tone: Tone = "ok") {
  nextId += 1;
  showToast?.({ id: nextId, text, tone });
}

/** Asks in a window of our own. False when they back out. */
export function ask(question: Question) {
  return new Promise<boolean>((answer) => {
    nextId += 1;
    if (showQuestion) showQuestion({ ...question, id: nextId, answer });
    else answer(false);
  });
}

export const askToClose = () =>
  ask({
    title: "Close without saving?",
    text: "Your changes in this window will be lost.",
    yes: "Discard",
    no: "Keep editing",
  });

export const askToDelete = (name: string) =>
  ask({
    title: `Delete ${name}?`,
    text: "It will be removed for everyone on the team.",
    yes: "Delete",
    no: "Keep it",
    danger: true,
  });

const looks = {
  ok: { icon: CircleCheck, color: "var(--ok)", soft: "var(--ok-soft)" },
  error: {
    icon: CircleAlert,
    color: "var(--critical)",
    soft: "var(--critical-soft)",
  },
  info: { icon: Info, color: "var(--accent)", soft: "var(--accent-soft)" },
};

/** Shows what notify() and ask() send. Mounted once, in the root layout. */
export function Feedback() {
  const list = useRef<HTMLDivElement>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [questions, setQuestions] = useState<Asked[]>([]);

  useEffect(() => {
    const box = list.current;
    box?.showPopover();
    showToast = (toast) => {
      // An open window covers the page, so move the messages above it.
      if (box && document.querySelector("dialog:modal")) {
        box.hidePopover();
        box.showPopover();
      }
      setToasts((current) => [...current.slice(-2), toast]);
    };
    showQuestion = (asked) => setQuestions((current) => [...current, asked]);
    return () => {
      showToast = null;
      showQuestion = null;
    };
  }, []);

  const leave = (id: number) =>
    setToasts((current) =>
      current.map((toast) =>
        toast.id === id ? { ...toast, leaving: true } : toast,
      ),
    );

  return (
    <>
      <div ref={list} popover="manual" role="status" className="toasts">
        {toasts.map((toast) => {
          const { icon: Icon, color, soft } = looks[toast.tone];
          return (
            <div
              key={toast.id}
              className={`toast ${toast.leaving ? "toast-leaving" : ""}`}
              onAnimationEnd={(event) => {
                if (toast.leaving && event.target === event.currentTarget)
                  setToasts((current) =>
                    current.filter((item) => item.id !== toast.id),
                  );
              }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                style={{ background: soft, color }}
              >
                <Icon size={19} aria-hidden="true" />
              </span>
              <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-5">
                {toast.text}
              </p>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => leave(toast.id)}
                className="icon-button h-9! w-9! shrink-0 text-[var(--muted)]"
              >
                <X size={16} aria-hidden="true" />
              </button>
              {/* The line is the timer: when it runs out, the message goes. */}
              <span
                aria-hidden="true"
                className="toast-time"
                style={{
                  background: color,
                  animationDuration: toast.tone === "error" ? "9s" : "5s",
                }}
                onAnimationEnd={() => leave(toast.id)}
              />
            </div>
          );
        })}
      </div>
      {questions.map((asked) => (
        <QuestionDialog
          key={asked.id}
          asked={asked}
          onAnswer={(yes) => {
            setQuestions((current) =>
              current.filter((item) => item.id !== asked.id),
            );
            asked.answer(yes);
          }}
        />
      ))}
    </>
  );
}

function QuestionDialog({
  asked,
  onAnswer,
}: {
  asked: Asked;
  onAnswer: (yes: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const answered = useRef(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const answer = (yes: boolean) => {
    if (answered.current) return;
    answered.current = true;
    closeDialog(dialog.current, () => {
      // Closing it properly puts the focus back where it was.
      dialog.current?.close();
      onAnswer(yes);
    });
  };
  const Icon = asked.danger ? Trash2 : asked.no ? CircleAlert : Info;
  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby={`ask-${asked.id}`}
      aria-describedby={asked.text ? `ask-text-${asked.id}` : undefined}
      onKeyDown={onEscape(() => answer(false))}
      onCancel={(event) => {
        event.preventDefault();
        answer(false);
      }}
      onClose={() => answer(false)}
      className="modal m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-[var(--surface)] p-6 text-center text-[var(--text)]"
    >
      <span
        className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${asked.danger ? "bg-[var(--critical-soft)] text-[var(--critical)]" : "bg-[var(--soon-soft)] text-[var(--soon)]"}`}
      >
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2
        id={`ask-${asked.id}`}
        className="heading mt-4 break-words text-xl font-semibold"
      >
        {asked.title}
      </h2>
      {asked.text ? (
        <p
          id={`ask-text-${asked.id}`}
          className="mt-2 text-sm leading-6 text-[var(--muted)]"
        >
          {asked.text}
        </p>
      ) : null}
      {/* The safe choice comes first, so it has the focus. */}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {asked.no ? (
          <button
            type="button"
            onClick={() => answer(false)}
            className="button flex-1 whitespace-nowrap bg-[var(--sunk)]"
          >
            {asked.no}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => answer(true)}
          className={`button flex-1 whitespace-nowrap ${asked.danger ? "bg-[var(--critical)] text-[var(--surface)]" : "bg-[var(--accent)] text-[var(--on-accent)]"}`}
        >
          {asked.yes}
        </button>
      </div>
    </dialog>
  );
}
