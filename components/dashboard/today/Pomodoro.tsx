"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";

type Phase = "work" | "break";

const presets = [
  { label: "25 / 5", work: 25, rest: 5 },
  { label: "50 / 10", work: 50, rest: 10 },
  { label: "Custom", work: 0, rest: 0 },
];

const clamp = (value: string) =>
  Math.min(180, Math.max(1, Math.floor(Number(value)) || 1));

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const field =
  "w-16 rounded-lg border border-border px-2 py-1.5 text-center text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function Pomodoro() {
  const [presetIndex, setPresetIndex] = useState(0);
  const [customWork, setCustomWork] = useState("25");
  const [customRest, setCustomRest] = useState("5");
  const [phase, setPhase] = useState<Phase>("work");
  const [remaining, setRemaining] = useState(25 * 60_000);
  const [endsAt, setEndsAt] = useState<number | null>(null);

  const isCustom = presetIndex === 2;
  const workMin = isCustom ? clamp(customWork) : presets[presetIndex].work;
  const restMin = isCustom ? clamp(customRest) : presets[presetIndex].rest;
  const running = endsAt !== null;
  const total = (phase === "work" ? workMin : restMin) * 60_000;

  useEffect(() => {
    if (endsAt === null) return;

    const id = setInterval(() => {
      const left = endsAt - Date.now();
      if (left > 0) {
        setRemaining(left);
        return;
      }

      const nextPhase: Phase = phase === "work" ? "break" : "work";
      const duration = (nextPhase === "work" ? workMin : restMin) * 60_000;
      setPhase(nextPhase);
      setRemaining(duration);
      setEndsAt(Date.now() + duration);
    }, 250);

    return () => clearInterval(id);
  }, [endsAt, phase, workMin, restMin]);

  function resetTo(work: number) {
    setPhase("work");
    setRemaining(work * 60_000);
    setEndsAt(null);
  }

  function choosePreset(index: number) {
    setPresetIndex(index);
    resetTo(index === 2 ? clamp(customWork) : presets[index].work);
  }

  function start() {
    setEndsAt(Date.now() + remaining);
  }

  function pause() {
    if (endsAt === null) return;
    setRemaining(Math.max(0, endsAt - Date.now()));
    setEndsAt(null);
  }

  function skip() {
    const nextPhase: Phase = phase === "work" ? "break" : "work";
    const duration = (nextPhase === "work" ? workMin : restMin) * 60_000;
    setPhase(nextPhase);
    setRemaining(duration);
    setEndsAt(running ? Date.now() + duration : null);
  }

  const seconds = Math.ceil(remaining / 1000);
  const label = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const fraction = total === 0 ? 0 : remaining / total;
  const isWork = phase === "work";

  const iconButton =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary";

  return (
    <div>
      <div role="group" aria-label="Timer length" className="flex flex-wrap justify-center gap-2">
        {presets.map((p, i) => (
          <button
            key={p.label}
            type="button"
            onClick={() => choosePreset(i)}
            disabled={running}
            aria-pressed={presetIndex === i}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
              presetIndex === i
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-muted hover:bg-primary-hover/10 hover:text-primary"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isCustom && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
          <input
            type="number"
            min={1}
            max={180}
            value={customWork}
            disabled={running}
            onChange={(e) => {
                setCustomWork(e.target.value);
                resetTo(clamp(e.target.value));
            }}
            onBlur={() => setCustomWork(String(clamp(customWork)))}
            aria-label="Work minutes"
            className={field}
          />
          <span>min work</span>
          <input
            type="number"
            min={1}
            max={180}
            value={customRest}
            disabled={running}
            onChange={(e) => {
                setCustomRest(e.target.value);
                resetTo(clamp(customWork));
            }}
            onBlur={() => setCustomRest(String(clamp(customRest)))}
            aria-label="Break minutes"
            className={field}
          />
          <span>min break</span>
        </div>
      )}

      <div
        className={`mt-5 flex flex-col items-center rounded-2xl px-4 py-6 transition-colors duration-500 ${
          isWork ? "bg-primary-soft/60" : "bg-accent/10"
        }`}
      >
        <div className="relative h-44 w-44">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="8" className="stroke-white" />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
              className={isWork ? "stroke-primary" : "stroke-accent"}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-extrabold tabular-nums" role="timer">
              {label}
            </span>
            <span
              className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isWork ? "bg-primary text-white" : "bg-accent text-white"
              }`}
            >
              {isWork ? "Focus" : "Break"}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm font-semibold text-muted">
          Focus {workMin} min · Break {restMin} min
        </p>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={running ? pause : start}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          {running ? <Pause size={18} /> : <Play size={18} />}
          {running ? "Pause" : "Start"}
        </button>
        <button type="button" onClick={() => resetTo(workMin)} aria-label="Reset" className={iconButton}>
          <RotateCcw size={18} />
        </button>
        <button type="button" onClick={skip} aria-label="Skip to next phase" className={iconButton}>
          <SkipForward size={18} />
        </button>
      </div>
    </div>
  );
}