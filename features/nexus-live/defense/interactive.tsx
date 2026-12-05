"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface DefenseStep {
  title: string;
  operation: string;
  detail: string;
  result: string;
}

export type StageValues = { label: string; value: number; limit: number }[][];

export function AlgorithmSteps({ steps, values }: { steps: DefenseStep[]; values?: StageValues }) {
  const [index, setIndex] = useState(0);
  const step = steps[index];
  return (
    <div className="rounded-card border border-border/20 bg-surface p-4 sm:p-6">
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((item, position) => (
          <li key={item.title}>
            <Button aria-pressed={position === index} className="w-full justify-start" onClick={() => setIndex(position)} type="button" variant={position === index ? "default" : "outline"}>
              {item.title}
            </Button>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="mt-5 grid min-h-36 gap-3 rounded-card bg-background p-4 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h3 className="font-medium">{step.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.detail}</p>
        </div>
        <dl className="space-y-2 text-sm">
          <div><dt className="text-muted-foreground">执行位置</dt><dd className="break-words font-code">{step.operation}</dd></div>
          <div><dt className="text-muted-foreground">步骤说明</dt><dd>{step.result}</dd></div>
        </dl>
      </div>
      {values ? (
        <dl aria-live="polite" className="mt-3 grid gap-2 sm:grid-cols-3">
          {values[index].map(({ label, value, limit }) => (
            <div className="space-y-1 rounded-card bg-background p-3" key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-code text-lg">{value}<span className="ml-1 text-xs">件</span></dd>
              <dd aria-hidden>
                <svg className="block h-2 w-full" preserveAspectRatio="none" viewBox="0 0 100 8">
                  <rect className="fill-surface" height="8" rx="2" width="100" />
                  <rect className="fill-emerald-600 dark:fill-emerald-400" height="8" rx="2" width={100 * value / limit} />
                </svg>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="mt-4 flex justify-between">
        <Button disabled={index === 0} onClick={() => setIndex(index - 1)} size="sm" type="button" variant="outline"><ChevronLeft className="size-4" />上一步</Button>
        <Button disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)} size="sm" type="button" variant="outline">下一步<ChevronRight className="size-4" /></Button>
      </div>
    </div>
  );
}

type Cell = readonly number[];

export function RouteIllustration({ request, columns, rows, obstacles, path }: {
  request: string;
  columns: number;
  rows: number;
  obstacles: Cell[];
  path: Cell[];
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const gridId = useId();
  const [x, y] = path[step];
  const [gx, gy] = path[path.length - 1];
  const distance = Math.abs(gx - x) + Math.abs(gy - y);
  if (!playing) {
    return <div className="space-y-3 rounded-card border border-border/20 bg-surface p-4">
      <p>已记录的中文请求：{request}</p>
      <Button onClick={() => setPlaying(true)} type="button" variant="outline">回放已记录的路线</Button>
    </div>;
  }
  return (
    <figure className="rounded-card border border-border/20 bg-surface p-4 sm:p-6">
      <p className="mb-3 text-sm">台式机本机模型和服务端 A* 的既有运行记录。网页回放仅读取此记录。</p>
      <svg aria-label="真实规划路线、起终点和障碍格" className="block max-h-80 w-full overflow-visible rounded-card bg-background" role="img" viewBox={`0 0 ${columns} ${rows}`}>
        <defs><pattern height="1" id={gridId} patternUnits="userSpaceOnUse" width="1">
          <path className="text-muted-foreground/30" d="M 1 0 H 0 V 1" fill="none" stroke="currentColor" strokeWidth="0.035" />
        </pattern></defs>
        <rect fill={`url(#${gridId})`} height={rows} width={columns} />
        {obstacles.map(([column, row]) => <rect className="fill-muted-foreground/60" height="0.88" key={`${column},${row}`} rx="0.1" width="0.88" x={column + 0.06} y={row + 0.06} />)}
        <polyline className="text-muted-foreground/45" fill="none" points={path.map(([cx, cy]) => `${cx + 0.5},${cy + 0.5}`).join(" ")} stroke="currentColor" strokeDasharray=".12 .14" strokeWidth=".13" />
        <polyline className="text-emerald-600 dark:text-emerald-400" fill="none" points={path.slice(0, step + 1).map(([cx, cy]) => `${cx + 0.5},${cy + 0.5}`).join(" ")} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth=".19" />
        <circle className="fill-amber-500" cx={gx + 0.5} cy={gy + 0.5} r=".25" />
        <circle className="fill-emerald-600 dark:fill-emerald-400" cx={x + 0.5} cy={y + 0.5} r=".26" />
      </svg>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="text-sm" htmlFor={`${gridId}-step`}>沿规划路线逐格查看</label>
        <input className="min-w-32 flex-1 accent-emerald-600" id={`${gridId}-step`} max={path.length - 1} min={0} onChange={event => setStep(Number(event.target.value))} type="range" value={step} />
        <output aria-live="polite" className="font-code text-sm">第 {step} / {path.length - 1} 步</output>
      </div>
      <figcaption className="mt-2 text-sm leading-6 text-muted-foreground">
        当前格点 [{x}, {y}]，已走 {step} 格，距终点的曼哈顿距离为 {distance}。虚线表示该次真实运行已经求出的剩余路径。
      </figcaption>
    </figure>
  );
}

export interface FramePair {
  label: string;
  baseline: string;
  variant: string;
  changed: number;
  total: number;
  detail: string;
}

export function FrameComparison({ comparisons }: { comparisons: FramePair[] }) {
  const [index, setIndex] = useState(0);
  const comparison = comparisons[index];
  const id = useId();
  return (
    <figure className="space-y-4 rounded-card border border-border/20 bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium" htmlFor={id}>原生渲染对照</label>
        <select className="rounded-control border border-border/30 bg-background p-2 text-sm" id={id} onChange={event => setIndex(Number(event.target.value))} value={index}>
          {comparisons.map(({ label }, position) => <option key={label} value={position}>{label}</option>)}
        </select>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {[["基准帧", comparison.baseline], ["实验帧", comparison.variant]].map(([name, src]) => (
          <div className="overflow-hidden rounded-card bg-background" key={name}>
            <Image alt={`${comparison.label}的${name}`} className="aspect-video h-auto w-full" height={1080} src={src} unoptimized width={1920} />
            <p className="px-3 py-2 text-sm">{name}</p>
          </div>
        ))}
      </div>
      <figcaption aria-live="polite" className="text-sm leading-6 text-muted-foreground">
        {comparison.detail}。变化像素 {comparison.changed.toLocaleString("zh-CN")} / {comparison.total.toLocaleString("zh-CN")}。
      </figcaption>
    </figure>
  );
}
