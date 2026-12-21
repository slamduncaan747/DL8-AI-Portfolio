"use client";

import { MODE_CONFIGS, type ModeConfig } from "@/lib/types";
import { ContourPad } from "./ContourPad";
import type { InputSource } from "./GestureCapture";

interface ModeSelectionProps {
  /** a finished drawing, as 64 gesture tokens */
  onDraw: (tokens: number[]) => void;
  input: InputSource;
  onInputChange: (input: InputSource) => void;
  onSelect: (mode: ModeConfig) => void;
  onTutorial: () => void;
}

export function ModeSelection({ onDraw, input, onInputChange, onSelect, onTutorial }: ModeSelectionProps) {
  const camera = input === "camera";
  return (
    <div>
      <h1>Draw a shape, get a melody</h1>
      <p className="mt-4 max-w-[60ch] text-[18px] text-[var(--text-secondary)]">
        You set where the tune rises and falls. A diffusion model, starting from noise, writes four bars that follow it.
      </p>

      <div className="mt-10 grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
        <ContourPad onGenerate={onDraw} />

        <section aria-labelledby="conduct">
          <h2 id="conduct" className="text-[1.5rem]">
            Or conduct it in time
          </h2>
          <p className="mt-2 text-[var(--text-secondary)]">Move to a metronome and the rhythm becomes yours too.</p>

          <div role="radiogroup" aria-label="Input" className="mt-5 inline-flex rounded-md border border-[var(--line)] bg-[var(--surface)] p-1 text-[15.5px]">
            {(
              [
                ["camera", "Camera"],
                ["pointer", "Mouse or touch"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                role="radio"
                aria-checked={input === value}
                onClick={() => onInputChange(value)}
                className={`min-h-10 rounded px-4 font-[560] transition-colors ${input === value ? "bg-[var(--ink)] text-white" : "text-[var(--text-secondary)] hover:text-[var(--ink)]"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ul className="mt-5 border-t border-[var(--line)]">
            {camera && <Choice title="Tutorial" body="Learn hold, up and down in about a minute." onClick={onTutorial} />}
            <Choice title="Beginner" body="8 slow beats, one every 1.4 seconds." onClick={() => onSelect(MODE_CONFIGS.beginner)} />
            <Choice title="Expert" body="64 beats at sixteenth-note speed, with sideways movement to repeat a note." onClick={() => onSelect(MODE_CONFIGS.expert)} />
          </ul>

          <p className="mt-5 text-[15px] leading-snug text-[var(--gray-light)]">
            {camera ? "Hand tracking runs in your browser, and video never leaves your device. Good light helps." : "Move up and down over the capture area."} Turn your sound on.
          </p>
        </section>
      </div>
    </div>
  );
}

function Choice({ title, body, onClick }: { title: string; body: string; onClick: () => void }) {
  return (
    <li className="border-b border-[var(--line)]">
      <button onClick={onClick} className="group flex w-full items-center justify-between gap-5 py-4 text-left">
        <span>
          <span className="block font-[620] group-hover:underline group-hover:underline-offset-4">{title}</span>
          <span className="mt-0.5 block text-[15.5px] leading-snug text-[var(--text-secondary)]">{body}</span>
        </span>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-[var(--ink-3)] group-hover:text-[var(--ink)]">
          <path d="M4 10h12M11 5l5 5-5 5" />
        </svg>
      </button>
    </li>
  );
}
