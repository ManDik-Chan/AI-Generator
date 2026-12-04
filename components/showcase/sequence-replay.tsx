"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";

import { RouteGrid, type GridScene } from "@/components/showcase/route-grid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ReplayStep {
  sequence: number;
  kind: string;
  name: string;
  label: string;
  detail?: string;
  failed: boolean;
  code?: string;
  codeDescription?: string;
  input: string | null;
  attempt?: number;
  durationMs: number;
}

export interface ReplayExample {
  key: string;
  title: string;
  note?: string;
  caption: string;
  passed: boolean;
  intro: ReactNode;
  result: ReactNode;
  steps: ReplayStep[];
  highlight: string[];
  route: { path: readonly (readonly number[])[]; title: string; revealAt: number } | null;
}

export function SequenceReplay({ cases, scene, defaultGridTitle, gridCaption }: {
  cases: ReplayExample[];
  scene: GridScene;
  defaultGridTitle: string;
  gridCaption: ReactNode;
}) {
  const [caseId, setCaseId] = useState(cases[0].key);
  const current = cases.find((item) => item.key === caseId) ?? cases[0];
  const { steps } = current;
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);

  const choose = (key: string) => { setCaseId(key); setShown(0); setPlaying(false); };
  useEffect(() => {
    if (!playing) return;
    if (shown >= steps.length) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setShown((value) => value + 1), shown === 0 ? 250 : 700);
    return () => window.clearTimeout(timer);
  }, [playing, shown, steps.length]);

  const done = shown >= steps.length;
  const route = current.route && shown >= current.route.revealAt ? current.route : null;

  return (
    <div className="grid gap-6 min-[1181px]:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="text-[.75rem] text-muted-foreground" id="replay-cases">选择一题</p>
        <ul aria-labelledby="replay-cases" className="mt-2 grid gap-0.5 min-[640px]:grid-cols-2 min-[1181px]:grid-cols-1">
          {cases.map((item) => {
            const key = item.key;
            const active = key === caseId;
            return (
              <li key={key}>
                <button aria-pressed={active} className={cn("flex w-full flex-col rounded-card px-4 py-3 text-left transition-colors duration-300", active ? "bg-foreground text-background" : "bg-surface hover:bg-surface-muted")} onClick={() => choose(key)} type="button">
                  <span className="flex items-center justify-between gap-2 text-[.875rem] font-medium">
                    {item.title}
                    <span className={cn("font-code text-[.6875rem]", active ? "text-background/70" : "text-muted-foreground")}>{item.passed ? "通过" : "未通过"}</span>
                  </span>
                  <span className={cn("mt-0.5 text-[.75rem] leading-5", active ? "text-background/75" : "text-muted-foreground")}>{item.note}</span>
                  <span className={cn("mt-1 font-code text-[.6875rem]", active ? "text-background/60" : "text-muted-foreground/80")}>{item.caption}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0 rounded-card bg-surface p-5 min-[821px]:p-7">
        {current.intro}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button onClick={() => { if (done) setShown(0); setPlaying((value) => !value || done); }} size="sm">{playing ? <><Pause className="size-3.5" />暂停</> : <><Play className="size-3.5" />{done ? "重新播放" : "播放"}</>}</Button>
          <Button aria-label="上一步" disabled={shown === 0} onClick={() => { setPlaying(false); setShown((value) => Math.max(0, value - 1)); }} size="icon-sm" variant="outline"><SkipBack className="size-3.5" /></Button>
          <Button aria-label="下一步" disabled={done} onClick={() => { setPlaying(false); setShown((value) => Math.min(steps.length, value + 1)); }} size="icon-sm" variant="outline"><SkipForward className="size-3.5" /></Button>
          <Button aria-label="重置" disabled={shown === 0} onClick={() => { setPlaying(false); setShown(0); }} size="icon-sm" variant="ghost"><RotateCcw className="size-3.5" /></Button>
          <span className="ml-1 font-code text-[.75rem] text-muted-foreground" aria-live="polite">{shown} / {steps.length} 步</span>
        </div>

        <div className="mt-6 grid gap-6 min-[1024px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ol className="relative min-w-0">
            {steps.map((step, index) => {
              const visible = index < shown;
              const { failed, code, input } = step;
              return (
                <li className={cn("grid grid-cols-[4.25rem_minmax(0,1fr)_auto] gap-3 border-t border-border/10 py-3 transition-opacity duration-500", visible ? "opacity-100" : "opacity-25")} key={step.sequence}>
                  <span className="pt-0.5 font-code text-[.6875rem] uppercase tracking-[.06em] text-muted-foreground">{step.kind}</span>
                  <span className="min-w-0">
                    <span className="block text-[.875rem] font-medium">{step.label} <span className="font-code text-[.75rem] font-normal text-muted-foreground">{step.name}</span>{step.attempt && step.attempt > 1 ? <span className="ml-1 text-[.75rem] text-muted-foreground">第 {step.attempt} 次</span> : null}</span>
                    <span className="mt-0.5 block text-[.75rem] leading-5 text-muted-foreground">{step.detail}</span>
                    {input ? <span className="mt-1 block font-code text-[.6875rem] text-muted-foreground">{input}</span> : null}
                    {visible && failed && code ? <span className="mt-1 block text-[.75rem] font-medium text-destructive-foreground">{code} · {step.codeDescription ?? ""}</span> : null}
                  </span>
                  <span className="text-right">
                    <span className={cn("block font-code text-[.6875rem] font-semibold", failed ? "text-destructive-foreground" : "text-success-foreground")}>{visible ? (failed ? "ERROR" : "OK") : "·"}</span>
                    <span className="block font-code text-[.6875rem] text-muted-foreground">{visible ? `${step.durationMs} ms` : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="min-w-0">
            <div className="overflow-hidden rounded-card">
              <RouteGrid scene={scene} highlight={current.highlight} path={route?.path} title={route?.title ?? defaultGridTitle} />
            </div>
            {gridCaption}

            {done ? current.result : null}
          </div>
        </div>
      </div>
    </div>
  );
}
