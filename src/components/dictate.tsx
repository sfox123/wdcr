"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { languages, type Recogniser, speech } from "@/lib/speech";

/** Speak instead of typing. Only the words are kept, not the sound. */
export function Dictate({ onWords }: { onWords: (words: string) => void }) {
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState("");
  const recogniser = useRef<Recogniser | null>(null);
  const deliver = useRef(onWords);
  useEffect(() => {
    deliver.current = onWords;
  });
  useEffect(() => () => recogniser.current?.abort(), []);

  const start = () => {
    const Speech = speech();
    setProblem("");
    if (!Speech) {
      setProblem(
        "This browser cannot turn speech into text. Use Chrome or Edge.",
      );
      return;
    }
    const listener = new Speech();
    listener.continuous = true;
    listener.interimResults = true;
    listener.lang = lang;
    let unfinished = "";
    listener.onresult = (event) => {
      unfinished = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const words = event.results[i][0].transcript.trim();
        if (event.results[i].isFinal && words) deliver.current(words);
        else unfinished += `${words} `;
      }
      setHeard(unfinished.trim());
    };
    listener.onerror = ({ error }) => {
      if (error === "aborted") return;
      setProblem(
        error === "no-speech"
          ? "Nothing was heard. Is another app, such as Teams, using the microphone?"
          : error === "audio-capture"
            ? "No microphone was found."
            : error === "network"
              ? "The browser's speech service cannot be reached. Check the internet."
              : "The microphone is blocked. Allow it in the browser's address bar.",
      );
    };
    listener.onend = () => {
      if (unfinished.trim()) deliver.current(unfinished.trim());
      setHeard("");
      setListening(false);
    };
    recogniser.current = listener;
    listener.start();
    setListening(true);
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-normal">
      <button
        type="button"
        aria-pressed={listening}
        onClick={() => (listening ? recogniser.current?.stop() : start())}
        className={`button flex items-center gap-2 ${listening ? "bg-[var(--critical)] text-[var(--surface)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}
      >
        {listening ? (
          <Square size={14} fill="currentColor" aria-hidden="true" />
        ) : (
          <Mic size={17} aria-hidden="true" />
        )}
        {listening ? "Stop" : "Speak"}
      </button>
      {listening ? null : (
        <select
          aria-label="Language spoken"
          value={lang}
          onChange={(event) => setLang(event.target.value)}
          className="field w-auto! text-sm!"
        >
          {languages.map((language) => (
            <option key={language.value} value={language.value}>
              {language.label}
            </option>
          ))}
        </select>
      )}
      <span
        role="status"
        className={problem ? "text-[var(--critical)]" : "text-[var(--muted)]"}
      >
        {problem || (listening ? heard || "Listening…" : "")}
      </span>
    </div>
  );
}
