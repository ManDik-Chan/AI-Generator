"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";
import { RouteGrid } from "@/features/nexus-showcase/components/route-grid";
import type { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { cn } from "@/lib/utils";

import type { scene as warehouseScene } from "@/features/nexus-showcase/data/scene";

type Case = (typeof agentBenchmark.cases)[number];
type Step = Case["trace"][number];

const caseLabels: Record<string, { title: string; note: string }> = {
  "normal-1": { title: "普通调拨", note: "完整的六步工具流" },
  "normal-16": { title: "追问：换商品", note: "在上次已验证的计划上只改一个字段" },
  "ambiguity-1": { title: "缺少目的地", note: "核对不通过，要求补充，不调用工具" },
  "stockOrCapacity-1": { title: "库存不足", note: "查库存后拒绝，不规划路线" },
  "unreachable-1": { title: "目标不可达", note: "A* 找不到路线，安全终止" },
  "faultInjection-1": { title: "工具故障", note: "库存接口第一次返回 503，重试后继续" },
  "normal-6": { title: "留出集失败 · 改数量", note: "模型把普通修改误判为越界" },
  "stockOrCapacity-3": { title: "留出集失败 · 改数量", note: "应在查库存后返回库存不足" },
};

const stepText: Record<string, { label: string; detail: string }> = {
  decision: { label: "读取请求", detail: "本机模型决定：查库存、要求补充，或拒绝。" },
  verify_requested_fields: { label: "核对字段", detail: "程序把源仓位、目标仓位、商品和数量与原话逐项比对。" },
  query_inventory: { label: "查询库存", detail: "通过仓储 API 读取该商品在源仓位的可用量。" },
  get_scene: { label: "读取场景", detail: "读取仓库地面布局：网格、障碍与仓位通道格。" },
  plan_route: { label: "规划路线", detail: "请求服务端 A* 路线预览，不预留、不写入。" },
  verify_route: { label: "复核路线", detail: "用独立的 BFS 检查最短步数、邻接、边界与障碍。" },
};

const codeText: Record<string, string> = {
  MISSING_DETAILS: "缺少必要字段",
  INSUFFICIENT_STOCK: "源仓位可用量不足",
  ROUTE_UNREACHABLE: "目标仓位不可达",
  DATABASE_UNAVAILABLE: "数据库不可用（注入的 503）",
  OUT_OF_SCOPE: "判定为超出范围",
};

const statusText: Record<string, string> = { planned: "计划已就绪", needs_input: "需要补充", rejected: "已拒绝" };

function describeCall(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const value = input as { quantity?: number; productId?: string; sourceLocationId?: string; targetLocationId?: string };
  return `${value.quantity} × ${value.productId}，${value.sourceLocationId} → ${value.targetLocationId}`;
}

export function TraceReplay({ cases, model, temperature, scene }: { cases: typeof agentBenchmark.cases; model: string; temperature: number; scene: typeof warehouseScene }) {
  const [caseId, setCaseId] = useState<string>(cases[0].id + cases[0].dataset);
  const current = cases.find((item) => item.id + item.dataset === caseId) ?? cases[0];
  const steps = current.trace as readonly Step[];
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
  const plan = current.tools.plan as null | { path: readonly (readonly number[])[]; steps: number; sourceLocationId: string; targetLocationId: string; productId: string; quantity: number };
  const routeShown = plan && steps.slice(0, shown).some((step) => step.name === "plan_route" && step.outcome === "ok");
  const highlight = useMemo(() => {
    const input = (steps.find((step) => "input" in step && step.input) as { input?: { sourceLocationId?: string; targetLocationId?: string } } | undefined)?.input;
    return input ? [input.sourceLocationId ?? "", input.targetLocationId ?? ""] : [];
  }, [steps]);

  return (
    <div className="grid gap-6 min-[1181px]:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="text-[.75rem] text-muted-foreground" id="replay-cases">选择一题</p>
        <ul aria-labelledby="replay-cases" className="mt-2 grid gap-0.5 min-[640px]:grid-cols-2 min-[1181px]:grid-cols-1">
          {cases.map((item) => {
            const key = item.id + item.dataset;
            const active = key === caseId;
            const meta = caseLabels[item.id];
            return (
              <li key={key}>
                <button aria-pressed={active} className={cn("flex w-full flex-col rounded-card px-4 py-3 text-left transition-colors duration-300", active ? "bg-foreground text-background" : "bg-surface hover:bg-surface-muted")} onClick={() => choose(key)} type="button">
                  <span className="flex items-center justify-between gap-2 text-[.875rem] font-medium">
                    {meta?.title ?? item.id}
                    <span className={cn("font-code text-[.6875rem]", active ? "text-background/70" : "text-muted-foreground")}>{item.tools.pass ? "通过" : "未通过"}</span>
                  </span>
                  <span className={cn("mt-0.5 text-[.75rem] leading-5", active ? "text-background/75" : "text-muted-foreground")}>{meta?.note}</span>
                  <span className={cn("mt-1 font-code text-[.6875rem]", active ? "text-background/60" : "text-muted-foreground/80")}>{item.dataset === "holdout" ? "留出" : "原题"} · {item.id}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0 rounded-card bg-surface p-5 min-[821px]:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <EvidenceTag kind="recorded">逐题回放</EvidenceTag>
          <span className="font-code text-[.6875rem] text-muted-foreground">{model} · temperature {temperature} · {current.tools.elapsedMs} ms</span>
        </div>
        <blockquote className="mt-5 text-[clamp(1.25rem,2vw,1.7rem)] font-medium leading-[1.3] tracking-[-.025em]">“{current.message}”</blockquote>
        {current.previousPlan ? (
          <p className="mt-3 text-[.8125rem] leading-5 text-muted-foreground">追问 · 上次已验证的计划：<span className="font-code text-foreground">{describeCall(current.previousPlan)}</span></p>
        ) : null}
        {current.fault ? (
          <p className="mt-3 text-[.8125rem] leading-5 text-muted-foreground">故障注入 · <span className="font-code text-foreground">{current.fault.tool}</span> 第 {current.fault.times} 次调用返回 {current.fault.fault}，只作用于隔离夹具</p>
        ) : null}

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
              const text = stepText[step.name];
              const failed = step.outcome !== "ok";
              const code = "code" in step ? (step.code as string | undefined) : undefined;
              const input = "input" in step ? describeCall(step.input) : null;
              return (
                <li className={cn("grid grid-cols-[4.25rem_minmax(0,1fr)_auto] gap-3 border-t border-border/10 py-3 transition-opacity duration-500", visible ? "opacity-100" : "opacity-25")} key={step.sequence}>
                  <span className="pt-0.5 font-code text-[.6875rem] uppercase tracking-[.06em] text-muted-foreground">{step.kind}</span>
                  <span className="min-w-0">
                    <span className="block text-[.875rem] font-medium">{text?.label ?? step.name} <span className="font-code text-[.75rem] font-normal text-muted-foreground">{step.name}</span>{"attempt" in step && step.attempt && step.attempt > 1 ? <span className="ml-1 text-[.75rem] text-muted-foreground">第 {step.attempt} 次</span> : null}</span>
                    <span className="mt-0.5 block text-[.75rem] leading-5 text-muted-foreground">{text?.detail}</span>
                    {input ? <span className="mt-1 block font-code text-[.6875rem] text-muted-foreground">{input}</span> : null}
                    {visible && failed && code ? <span className="mt-1 block text-[.75rem] font-medium text-destructive-foreground">{code} · {codeText[code] ?? ""}</span> : null}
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
              <RouteGrid scene={scene} highlight={highlight} path={routeShown && plan ? plan.path : undefined} title={routeShown && plan ? `记录的 A* 路线：${plan.steps} 步` : "warehouse-demo 地面布局"} />
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="illustration" />用记录的路线坐标重画的地面，不是原生渲染。</p>

            {done ? (
              <div className="mt-5 border-t border-foreground pt-4">
                <p className="text-[1.0625rem] font-medium">{statusText[current.tools.status] ?? current.tools.status}{current.tools.code ? <span className="ml-2 font-code text-[.8125rem] text-muted-foreground">{current.tools.code}</span> : null}</p>
                {plan ? (
                  <p className="mt-2 text-[.8125rem] leading-6">{describeCall(plan)} · {plan.steps} 步，A*，已复核为最短。<b className="font-medium">没有创建任务，也没有预留库存</b>：操作员在控制台复核后，才能点击“Create transfer task…”提交一次带幂等键的创建。</p>
                ) : (
                  <p className="mt-2 text-[.8125rem] leading-6">{current.tools.code ? `${codeText[current.tools.code] ?? current.tools.code}。` : ""}没有生成计划，什么也没有写入。</p>
                )}
                {!current.tools.pass ? <p className="mt-2 text-[.8125rem] leading-6 text-destructive-foreground">评分：未通过（{current.tools.failureReason}）。期望 {typeof current.expected === "string" ? current.expected : describeCall(current.expected)}。这一失败保留在正式分数中。</p> : null}
                <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-card bg-border/10 text-[.75rem]">
                  {([["自主 Agent", current.tools], ["固定工具流", current.fixed], ["无工具", current.noTools]] as const).map(([name, result]) => (
                    <div className="bg-surface-raised px-3 py-2.5" key={name}>
                      <dt className="text-muted-foreground">{name}</dt>
                      <dd className={cn("mt-0.5 font-medium", result.pass ? "text-success-foreground" : "text-destructive-foreground")}>{result.pass ? "通过" : "未通过"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
