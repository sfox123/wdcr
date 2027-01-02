export type SpeechResult = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
export type Recogniser = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechResult) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

/** The browser's own speech-to-text, where it has one. */
export function speech(): (new () => Recogniser) | undefined {
  const browser = window as unknown as Record<
    "SpeechRecognition" | "webkitSpeechRecognition",
    (new () => Recogniser) | undefined
  >;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export const languages = [
  { value: "en-IN", label: "English (South Asia)" },
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "ta-IN", label: "Tamil" },
  { value: "si-LK", label: "Sinhala" },
  { value: "hi-IN", label: "Hindi" },
];
