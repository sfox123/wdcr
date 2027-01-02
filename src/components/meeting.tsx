"use client";

import { Mic, Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/dialog";
import { ask } from "@/components/feedback";
import { SelectField, TextField } from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import type { Project } from "@/lib/records";
import { languages, type Recogniser, speech } from "@/lib/speech";
import type { WorkFile } from "@/lib/work";

export type MeetingDraft = {
  title: string;
  project: string;
  /** YYYY-MM-DD */
  date: string;
  text: string;
  file?: WorkFile;
};

const DRAFT = "wdcr-meeting-draft";
const store = (draft: MeetingDraft | null) => {
  try {
    if (draft) localStorage.setItem(DRAFT, JSON.stringify(draft));
    else localStorage.removeItem(DRAFT);
  } catch {
    // A full or blocked store only costs the safety copy.
  }
};
export const clearMeetingDraft = () => store(null);
export function readMeetingDraft(): MeetingDraft | null {
  try {
    return JSON.parse(localStorage.getItem(DRAFT) ?? "null");
  } catch {
    return null;
  }
}

/** After this long without a word, something is probably wrong. */
const SILENCE = 12_000;

type Live = MeetingDraft & { paused: boolean; saving: boolean };

/**
 * Listens to the microphone and writes down what is said, while the person
 * keeps using the hub. The words come from the browser's own speech service.
 */
export function useMeeting(onFinish: (draft: MeetingDraft) => void) {
  const { upload } = useHubActions();
  const [live, setLive] = useState<Live | null>(null);
  const [interim, setInterim] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState("");
  /** True when nothing has been heard for a while. */
  const [silent, setSilent] = useState(false);
  const recogniser = useRef<Recogniser | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  /** Read by browser events, which outlive a render. */
  const now = useRef<{
    draft: MeetingDraft | null;
    listening: boolean;
    quickEnds: number;
    startedAt: number;
    /** Words the speech service has not confirmed yet. */
    unfinished: string;
    heardAt: number;
  }>({
    draft: null,
    listening: false,
    quickEnds: 0,
    startedAt: 0,
    unfinished: "",
    heardAt: 0,
  });

  const running = Boolean(live && !live.paused && !live.saving);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSeconds((value) => value + 1);
      setSilent(Date.now() - now.current.heardAt > SILENCE);
    }, 1000);
    // Keeps a phone or laptop screen on, where the browser allows it.
    let lock: { release: () => Promise<void> } | undefined;
    navigator.wakeLock
      ?.request("screen")
      .then((value) => {
        lock = value;
      })
      .catch(() => undefined);
    return () => {
      clearInterval(timer);
      void lock?.release().catch(() => undefined);
    };
  }, [running]);

  const active = live !== null;
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);

  useEffect(
    () => () => {
      now.current.listening = false;
      recogniser.current?.abort();
      for (const track of recorder.current?.stream.getTracks() ?? [])
        track.stop();
    },
    [],
  );

  const write = (heard: string) => {
    const { draft } = now.current;
    if (!heard || !draft) return;
    const text = draft.text + heard;
    now.current.draft = { ...draft, text };
    store(now.current.draft);
    setLive((current) => current && { ...current, text });
  };
  /** Keeps words that were still being worked out when listening stopped. */
  const keepUnfinished = () => {
    const words = now.current.unfinished;
    now.current.unfinished = "";
    setInterim("");
    if (words) write(`${words}\n`);
  };

  const listen = (lang: string) => {
    const Speech = speech();
    if (!Speech) return;
    const listener = new Speech();
    listener.continuous = true;
    listener.interimResults = true;
    listener.lang = lang;
    listener.onresult = (event) => {
      let heard = "";
      let unfinished = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const words = event.results[i][0].transcript.trim();
        if (!event.results[i].isFinal) unfinished += `${words} `;
        else if (words) heard += `${words}\n`;
      }
      now.current.unfinished = unfinished.trim();
      now.current.heardAt = Date.now();
      setSilent(false);
      setInterim(unfinished.trim());
      write(heard);
    };
    listener.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") {
        now.current.listening = false;
        setProblem(
          "The microphone is blocked. Allow it in the browser's address bar, then press Continue.",
        );
        setLive((current) => current && { ...current, paused: true });
      } else if (error === "audio-capture") {
        now.current.listening = false;
        setProblem(
          "No microphone was found. Plug one in or choose one in the browser, then press Continue.",
        );
        setLive((current) => current && { ...current, paused: true });
      } else if (error === "network" || error === "language-not-supported") {
        now.current.listening = false;
        setProblem(
          error === "network"
            ? "The browser's speech service cannot be reached. Check the internet, then press Continue."
            : "This browser cannot write down this language. Stop, then start again in another one.",
        );
        setLive((current) => current && { ...current, paused: true });
      }
    };
    // Browsers stop listening after a silence, so start again until told not to.
    listener.onend = () => {
      const state = now.current;
      keepUnfinished();
      if (!state.listening) return;
      state.quickEnds =
        Date.now() - state.startedAt < 1000 ? state.quickEnds + 1 : 0;
      if (state.quickEnds > 5) {
        state.listening = false;
        setProblem("Listening stopped. Press Continue to try again.");
        setLive((current) => current && { ...current, paused: true });
        return;
      }
      state.startedAt = Date.now();
      setTimeout(() => {
        if (now.current.listening) {
          try {
            listener.start();
          } catch {
            // Already listening.
          }
        }
      }, 200);
    };
    recogniser.current = listener;
    now.current.listening = true;
    now.current.quickEnds = 0;
    now.current.startedAt = Date.now();
    now.current.heardAt = Date.now();
    setSilent(false);
    listener.start();
  };

  const start = async (
    draft: MeetingDraft,
    { lang, keepAudio }: { lang: string; keepAudio: boolean },
  ): Promise<string | null> => {
    if (!speech())
      return "This browser cannot turn speech into text. Use Chrome or Edge.";
    if (keepAudio) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        const next = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
        chunks.current = [];
        next.ondataavailable = ({ data }) => {
          if (data.size) chunks.current.push(data);
        };
        next.start(5000);
        recorder.current = next;
      } catch {
        return "The microphone is blocked. Allow it in the browser, then try again.";
      }
    }
    now.current.draft = draft;
    now.current.unfinished = "";
    setSeconds(0);
    setProblem("");
    setInterim("");
    setLive({ ...draft, paused: false, saving: false });
    listen(lang);
    return null;
  };

  const pause = () => {
    now.current.listening = false;
    recogniser.current?.stop();
    if (recorder.current?.state === "recording") recorder.current.pause();
    setLive((current) => current && { ...current, paused: true });
  };
  const resume = () => {
    setProblem("");
    if (recorder.current?.state === "paused") recorder.current.resume();
    setLive((current) => current && { ...current, paused: false });
    listen(recogniser.current?.lang ?? "en-IN");
  };

  const finish = async () => {
    now.current.listening = false;
    setLive((current) => current && { ...current, saving: true });
    recogniser.current?.stop();
    // The last few words arrive just after listening stops.
    await new Promise((done) => setTimeout(done, 900));
    keepUnfinished();
    let file: WorkFile | undefined;
    const audio = recorder.current;
    if (audio && audio.state !== "inactive") {
      await new Promise<void>((done) => {
        audio.onstop = () => done();
        audio.stop();
      });
      for (const track of audio.stream.getTracks()) track.stop();
      const type = (audio.mimeType || "audio/webm").split(";")[0];
      try {
        file = await upload(
          new File(
            chunks.current,
            `meeting.${type.includes("mp4") ? "m4a" : "webm"}`,
            { type },
          ),
          "recording",
        );
      } catch (error) {
        await ask({
          title: "The sound was not kept",
          text:
            error instanceof Error && error.message === "too_large"
              ? "The sound recording is over 25 MB. The written text is safe and opens next."
              : "The audio did not upload. The written text is safe and opens next.",
          yes: "Open the text",
        });
      }
    }
    recorder.current = null;
    chunks.current = [];
    const { draft } = now.current;
    now.current.draft = null;
    setLive(null);
    setInterim("");
    if (draft) {
      const finished = { ...draft, ...(file ? { file } : {}) };
      store(finished);
      onFinish(finished);
    }
  };

  return {
    live,
    interim,
    seconds,
    problem,
    silent,
    start,
    pause,
    resume,
    finish,
  };
}

export type Meeting = ReturnType<typeof useMeeting>;

const clock = (seconds: number) =>
  [
    ...(seconds >= 3600 ? [Math.floor(seconds / 3600)] : []),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part, index) => (index ? String(part).padStart(2, "0") : part))
    .join(":");

/** Stays in the corner while the meeting runs, on every page of the hub. */
export function MeetingDock({ meeting }: { meeting: Meeting }) {
  const { live, interim, seconds, problem, silent } = meeting;
  if (!live) return null;
  const said = `${live.text.trim().split("\n").slice(-3).join(" ")} ${interim}`;
  return (
    <section
      aria-label="Meeting"
      className="fixed inset-x-3 bottom-24 z-30 ml-auto max-w-sm rounded-3xl bg-[var(--ink)] p-4 text-white shadow-2xl ring-1 ring-white/20 lg:bottom-5 lg:right-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`h-3 w-3 shrink-0 rounded-full ${live.paused ? "bg-white/40" : "animate-pulse bg-[#ff6b5e]"}`}
        />
        <strong className="min-w-0 flex-1 truncate">{live.title}</strong>
        <span className="tabular-nums">{clock(seconds)}</span>
      </div>
      <p className="mt-3 line-clamp-4 min-h-12 text-sm leading-6 text-white/85">
        {problem || said.trim() || (live.paused ? "Paused" : "Listening…")}
      </p>
      <p role="status" className="text-sm font-semibold text-[var(--pop)]">
        {silent && !live.paused && !live.saving && !problem
          ? "I can’t hear anyone. Check the microphone is on, and that Teams or another app is not using it. For a call, turn the speaker up."
          : ""}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={live.saving}
          onClick={live.paused ? meeting.resume : meeting.pause}
          className="button flex items-center gap-2 bg-white/15"
        >
          {live.paused ? (
            <Play size={16} aria-hidden="true" />
          ) : (
            <Pause size={16} aria-hidden="true" />
          )}
          {live.paused ? "Continue" : "Pause"}
        </button>
        <button
          type="button"
          disabled={live.saving}
          onClick={() => void meeting.finish()}
          className="button flex flex-1 items-center justify-center gap-2 bg-[var(--pop)] text-[var(--on-pop)]"
        >
          <Square size={14} fill="currentColor" aria-hidden="true" />
          {live.saving ? "Finishing…" : "Stop and make note"}
        </button>
      </div>
    </section>
  );
}

export function StartMeeting({
  meeting,
  projects,
  project = "",
  today,
  onClose,
}: {
  meeting: Meeting;
  projects: Project[];
  project?: string;
  today: string;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(`Meeting, ${today}`);
  const [projectId, setProjectId] = useState(project);
  const [lang, setLang] = useState("en-IN");
  const [keepAudio, setKeepAudio] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <Dialog title="Start a meeting" onClose={onClose}>
      <form
        className="mt-4 grid gap-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const error = await meeting.start(
            { title: title.trim(), project: projectId, date: today, text: "" },
            { lang, keepAudio },
          );
          if (error) setMessage(error);
          else onClose();
        }}
      >
        <TextField
          label="Title"
          required
          value={title}
          onChange={setTitle}
          maxLength={180}
        />
        <SelectField
          label="Project"
          value={projectId}
          onChange={setProjectId}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
          empty="No project"
        />
        <SelectField
          label="Language spoken"
          value={lang}
          onChange={setLang}
          options={languages}
        />
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={keepAudio}
            onChange={(event) => setKeepAudio(event.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[var(--accent)]"
          />
          <span>
            <strong>Also keep the sound recording</strong>
            <span className="block text-[var(--muted)]">
              You can play it back from the note.
            </span>
          </span>
        </label>
        <div className="rounded-2xl bg-[var(--soon-soft)] px-4 py-3 text-sm leading-6 text-[var(--soon)]">
          Tell everyone first. The sound goes to your browser’s speech service
          (Google or Microsoft) to become text. Only this device’s microphone is
          heard, so for a Teams or Zoom call use the speaker, not headphones.
        </div>
        <p role="alert" className="text-sm text-[var(--critical)]">
          {message}
        </p>
        <button
          type="submit"
          className="button flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <Mic size={18} aria-hidden="true" />
          Start listening
        </button>
      </form>
    </Dialog>
  );
}
