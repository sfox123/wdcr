"use client";

import { Mic, MicOff, Plus, Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  createDeliverableAction,
  createNoteAction,
  createProjectAction,
  createTaskAction,
} from "./actions";

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void)
    | null;
};

export function QuickAdd({
  projects,
  team,
  userName,
  today,
  initialTab,
  initialTitle,
}: {
  projects: Array<{ id: string; name: string }>;
  team: string[];
  userName: string;
  today: string;
  initialTab: "note" | "task";
  initialTitle?: string;
}) {
  const [tab, setTab] = useState<"project" | "deliverable" | "task" | "note">(
    initialTab,
  );
  const [body, setBody] = useState("");
  const [summary, setSummary] = useState("");
  const [dictating, setDictating] = useState(false);
  const [recording, setRecording] = useState(false);
  const [attachmentKey, setAttachmentKey] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startDictation = () => {
    const SpeechRecognition =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ??
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech dictation is not available in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setBody(transcript);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setDictating(true);
  };

  const stopDictation = () => {
    recognitionRef.current?.stop();
    setDictating(false);
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      alert("Recording is not available in this browser.");
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      chunksRef.current.push(event.data);
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
      await uploadFile(
        new File([blob], `meeting-${Date.now()}.webm`, {
          type: recorder.mimeType,
        }),
      );
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
  };

  const uploadFile = async (file: File) => {
    const response = await fetch("/api/files/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
      }),
    });
    if (!response.ok) throw new Error("upload_url_failed");
    const result = (await response.json()) as { url: string; key: string };
    await fetch(result.url, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    setAttachmentKey(result.key);
    setAttachmentName(file.name);
  };

  return (
    <main className="min-h-screen bg-[var(--background)] p-5 sm:p-8">
      <section className="mx-auto max-w-4xl">
        <a href="/" className="text-sm font-semibold text-[var(--accent)]">
          ← Back to the Hub
        </a>
        <div className="mt-5 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent)] text-[var(--on-accent)]">
            <Plus size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--accent)]">
              Quick add
            </p>
            <h1 className="heading text-3xl font-semibold">
              Add to the team hub
            </h1>
          </div>
        </div>

        <div className="mt-7 flex gap-2 overflow-x-auto">
          {(["note", "project", "deliverable", "task"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`cursor-pointer rounded-full px-5 py-3 text-sm font-semibold ${
                tab === item
                  ? "bg-[var(--pop)] text-[var(--on-pop)]"
                  : "bg-[var(--surface)]"
              }`}
            >
              {item === "note"
                ? "Meeting / Note"
                : item === "project"
                  ? "Project"
                  : item === "deliverable"
                    ? "Deliverable"
                    : "Task"}
            </button>
          ))}
        </div>

        {tab === "project" ? (
          <form
            action={createProjectAction}
            className="mt-5 grid gap-4 rounded-3xl bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-semibold">Create a project</h2>
            <label className="text-sm font-semibold">
              Project name
              <input
                name="name"
                required
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <label className="text-sm font-semibold">
              Description
              <textarea
                name="description"
                rows={3}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Project leader
                <select
                  name="leadName"
                  required
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">Choose a person</option>
                  {team.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Status
                <select
                  name="status"
                  defaultValue="Active"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Planned</option>
                  <option>Active</option>
                  <option>On hold</option>
                  <option>Completed</option>
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-semibold">
                Start
                <input
                  name="startsOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
              <label className="text-sm font-semibold">
                End
                <input
                  name="endsOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
              <label className="text-sm font-semibold">
                Reporting
                <select
                  name="reporting"
                  defaultValue="Monthly"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Weekly</option>
                  <option>Fortnightly</option>
                  <option>Monthly</option>
                  <option>Quarterly</option>
                  <option>Six-monthly</option>
                  <option>Annual</option>
                  <option>None</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
            >
              Create project
            </button>
          </form>
        ) : null}

        {tab === "deliverable" ? (
          <form
            action={createDeliverableAction}
            className="mt-5 grid gap-4 rounded-3xl bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-semibold">
              Add a project deliverable
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Project leaders and administrators can add and manage
              deliverables.
            </p>
            <label className="text-sm font-semibold">
              Deliverable title
              <input
                name="title"
                required
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Project
                <select
                  name="projectId"
                  required
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">Choose a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Type
                <select
                  name="type"
                  defaultValue="Report"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Report</option>
                  <option>Data</option>
                  <option>Tool</option>
                  <option>Training</option>
                  <option>Journal article</option>
                  <option>Model</option>
                  <option>Other</option>
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Owner
                <select
                  name="ownerName"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">Not set</option>
                  {team.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Due date
                <input
                  name="dueOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
            </div>
            <label className="text-sm font-semibold">
              Notes
              <textarea
                name="notes"
                rows={3}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
            >
              Add deliverable
            </button>
          </form>
        ) : null}

        {tab === "task" ? (
          <form
            action={createTaskAction}
            className="mt-5 grid gap-4 rounded-3xl bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-semibold">Add a task</h2>
            <label className="text-sm font-semibold">
              Task
              <input
                name="title"
                required
                defaultValue={initialTitle}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-semibold">
                Project
                <select
                  name="projectId"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">Stand-alone</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Assign
                <select
                  name="ownerName"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">Unassigned / claim later</option>
                  {team.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                Due
                <input
                  name="dueOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
            >
              Add task
            </button>
          </form>
        ) : null}

        {tab === "note" ? (
          <form
            action={createNoteAction}
            className="mt-5 grid gap-4 rounded-3xl bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-semibold">
              Save a meeting or note
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Title
                <input
                  name="title"
                  required
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
              <label className="text-sm font-semibold">
                Related project
                <select
                  name="projectId"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option value="">No project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-sm font-semibold">
                Date
                <input
                  name="heldOn"
                  type="date"
                  defaultValue={today}
                  required
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
              <label className="text-sm font-semibold">
                Kind
                <select
                  name="kind"
                  defaultValue="Project meeting"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Project meeting</option>
                  <option>External partner</option>
                  <option>Workshop or event</option>
                  <option>Collaboration discussion</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="text-sm font-semibold">
                Place
                <select
                  name="place"
                  defaultValue="Teams"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>In person</option>
                  <option>Teams</option>
                  <option>Zoom</option>
                  <option>Other</option>
                </select>
              </label>
            </div>
            <label className="text-sm font-semibold">
              People / partner
              <input
                name="withWhom"
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={dictating ? stopDictation : startDictation}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${dictating ? "bg-[var(--critical-soft)] text-[var(--critical)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}
              >
                {dictating ? <MicOff size={18} /> : <Mic size={18} />}{" "}
                {dictating ? "Stop dictation" : "Dictate summary"}
              </button>
              <button
                type="button"
                onClick={toggleRecording}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${recording ? "bg-[var(--critical-soft)] text-[var(--critical)]" : "bg-[var(--soon-soft)] text-[var(--soon)]"}`}
              >
                {recording ? <MicOff size={18} /> : <Mic size={18} />}{" "}
                {recording ? "Stop recording" : "Record meeting"}
              </button>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-semibold">
                <Upload size={18} /> Attach recording / transcript
                <input
                  type="file"
                  accept=".docx,.pdf,.vtt,.srt,.txt,.md,.mp3,.m4a,.wav,.webm,.xlsx,.pptx,.csv,image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file)
                      void uploadFile(file).catch(() =>
                        alert("Upload failed."),
                      );
                  }}
                />
              </label>
            </div>
            {attachmentName ? (
              <p className="rounded-xl bg-[var(--ok-soft)] px-4 py-3 text-sm font-semibold text-[var(--ok)]">
                Attached: {attachmentName}
              </p>
            ) : null}
            <input type="hidden" name="attachmentKey" value={attachmentKey} />
            <input type="hidden" name="attachmentName" value={attachmentName} />
            <label className="text-sm font-semibold">
              Summary
              <textarea
                name="summary"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                rows={3}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <label className="text-sm font-semibold">
              Full transcript / notes
              <textarea
                name="body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={8}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <p className="text-xs text-[var(--muted)]">
              Saved by {userName}. The full text and attachments stay with the
              team record.
            </p>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
            >
              Save note
            </button>
          </form>
        ) : null}
      </section>
    </main>
  );
}
