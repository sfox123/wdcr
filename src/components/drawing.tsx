"use client";

import "@excalidraw/excalidraw/index.css";
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  Excalidraw,
  MainMenu,
  reconcileElements,
  restoreElements,
  viewportCoordsToSceneCoords,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { StickyNote } from "lucide-react";
import { useEffect, useState } from "react";
import { Dictate } from "@/components/dictate";
import { useHubActions } from "@/components/hub-actions";
import { canShare, type Scene, type SceneElement } from "@/lib/scene";

type Elements = ReturnType<ExcalidrawImperativeAPI["getSceneElements"]>;

const EVERY = 2500;
const papers = [
  { label: "Yellow", color: "#ffe69a" },
  { label: "Pink", color: "#f9d5f0" },
  { label: "Blue", color: "#c3edf7" },
  { label: "Green", color: "#cdeedd" },
  { label: "Purple", color: "#d5cffc" },
];
const PAPER = { width: 200, height: 150, gap: 20 };

const stamp = (element: { version: number; versionNonce: number }) =>
  `${element.version}:${element.versionNonce}`;

export type SaveState = "saved" | "saving" | "failed" | "full";

/**
 * The drawing area. Every few seconds it sends what changed here and takes in
 * what others changed, so a team can draw together and nothing needs saving.
 */
export default function Drawing({
  id,
  author,
  theme,
  onState,
  flush,
}: {
  id: string;
  author: string;
  theme: "light" | "dark";
  onState: (state: SaveState) => void;
  /** Filled in here, so the page can wait for the last save before leaving. */
  flush: { current: (() => Promise<boolean>) | null };
}) {
  const { syncBoard } = useHubActions();
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const [text, setText] = useState("");
  const [paper, setPaper] = useState(papers[0].color);

  useEffect(() => {
    if (!api) return;
    let rev = 0;
    let busy: Promise<boolean> | null = null;
    let stopped = false;
    let first = true;
    /** The version of each element that the server has. */
    const known = new Map<string, string>();

    const receive = (scene: Scene) => {
      rev = scene.rev;
      const remote = restoreElements(
        scene.elements as unknown as Elements,
        null,
      ) as unknown as Parameters<typeof reconcileElements>[1];
      for (const element of scene.elements)
        known.set(element.id, stamp(element));
      if (stopped) return;
      api.updateScene({
        elements: reconcileElements(
          api.getSceneElementsIncludingDeleted(),
          remote,
          api.getAppState(),
        ),
        // Undo must only take back this person's own changes.
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      if (first && scene.elements.some((element) => !element.isDeleted))
        api.scrollToContent(undefined, { fitToContent: true });
    };

    const changes = () =>
      api
        .getSceneElementsIncludingDeleted()
        .filter(
          (element) =>
            canShare(element) && known.get(element.id) !== stamp(element),
        );

    const sync = async (): Promise<boolean> => {
      const sending = changes();
      // Drawing goes on while this is sent, so remember what exactly was sent.
      const sent = sending.map((element) => [element.id, stamp(element)]);
      if (sent.length) onState("saving");
      try {
        const scene = await syncBoard(
          id,
          rev,
          sending as unknown as SceneElement[],
        );
        for (const [key, version] of sent) known.set(key, version);
        if (scene) receive(scene);
        first = false;
        onState(changes().length ? "saving" : "saved");
        return true;
      } catch (error) {
        onState(
          error instanceof Error && error.message === "too_large"
            ? "full"
            : "failed",
        );
        return false;
      }
    };
    const once = () => {
      busy ??= sync().finally(() => {
        busy = null;
      });
      return busy;
    };
    flush.current = async () => {
      await busy;
      return changes().length ? once() : true;
    };

    void once();
    const timer = setInterval(() => {
      if (!document.hidden || changes().length) void once();
    }, EVERY);
    const warn = (event: BeforeUnloadEvent) => {
      if (changes().length) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("beforeunload", warn);
      flush.current = null;
    };
  }, [api, id, syncBoard, onState, flush]);

  const addPaper = () => {
    const words = text.trim();
    if (!api || !words) return;
    const state = api.getAppState();
    const corner = viewportCoordsToSceneCoords(
      {
        clientX: state.offsetLeft + state.width * 0.2,
        clientY: state.offsetTop + state.height * 0.25,
      },
      state,
    );
    const taken = api.getSceneElements();
    const step = {
      x: PAPER.width + PAPER.gap,
      y: PAPER.height + PAPER.gap,
    };
    // The first free spot, row by row, near where the person is looking.
    let place = corner;
    for (let n = 0; n < 200; n++) {
      const spot = {
        x: corner.x + (n % 4) * step.x,
        y: corner.y + Math.floor(n / 4) * step.y,
      };
      place = spot;
      if (
        !taken.some(
          (item) =>
            item.x < spot.x + PAPER.width &&
            item.x + item.width > spot.x &&
            item.y < spot.y + PAPER.height &&
            item.y + item.height > spot.y,
        )
      )
        break;
    }
    const made = convertToExcalidrawElements([
      {
        type: "rectangle",
        ...place,
        width: PAPER.width,
        height: PAPER.height,
        backgroundColor: paper,
        strokeColor: "transparent",
        fillStyle: "solid",
        roughness: 0,
        roundness: { type: 3 },
        label: {
          text: `${words}\n\n${author}`,
          fontSize: 16,
          fontFamily: 6,
          strokeColor: "#14282a",
        },
      },
    ]);
    api.updateScene({
      elements: [...api.getSceneElementsIncludingDeleted(), ...made],
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    setText("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] px-3 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          addPaper();
        }}
      >
        <input
          aria-label="Sticky note text"
          placeholder="Type an idea and press Enter"
          value={text}
          maxLength={280}
          onChange={(event) => setText(event.target.value)}
          className="field min-w-0 flex-1 basis-48"
        />
        <Dictate
          onWords={(said) =>
            setText((current) => `${current} ${said}`.trim().slice(0, 280))
          }
        />
        <fieldset className="flex gap-1.5">
          <legend className="sr-only">Note colour</legend>
          {papers.map(({ label, color }) => (
            <label key={color} className="cursor-pointer" title={label}>
              <input
                type="radio"
                name="paper"
                checked={paper === color}
                onChange={() => setPaper(color)}
                className="peer sr-only"
              />
              <span
                className="block h-8 w-8 rounded-lg ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)] peer-checked:ring-2 peer-focus-visible:ring-4"
                style={{ background: color }}
              />
              <span className="sr-only">{label}</span>
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          disabled={!api || !text.trim()}
          className="button flex items-center gap-2 bg-[var(--pop)] text-[var(--on-pop)]"
        >
          <StickyNote size={17} aria-hidden="true" />
          Add note
        </button>
      </form>
      <div className="min-h-0 flex-1">
        <Excalidraw
          excalidrawAPI={setApi}
          theme={theme}
          initialData={{ appState: { currentItemFontFamily: 6 } }}
          UIOptions={{
            tools: { image: false },
            canvasActions: { loadScene: false, saveToActiveFile: false },
          }}
        >
          <MainMenu>
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
            <MainMenu.DefaultItems.Help />
          </MainMenu>
        </Excalidraw>
      </div>
    </div>
  );
}
