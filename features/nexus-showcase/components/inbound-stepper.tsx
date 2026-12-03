"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";
import type { InboundStep } from "@/features/nexus-showcase/data/inventory";
import { cn } from "@/lib/utils";

const actorLabel = { operator: "操作员", admin: "管理员", system: "测试" } as const;
const states = ["DRAFT", "CONFIRMED", "REVERSED"] as const;

/** Steps through the asserted inbound lifecycle of SKU-HIGH-QA: request, state, stock and amount. */
export function InboundStepper({ inboundSteps }: { inboundSteps: InboundStep[] }) {
  const [index, setIndex] = useState(0);
  const step = inboundSteps[index];
  const previous = index > 0 ? inboundSteps[index - 1] : null;
  const stockChanged = previous && previous.stock !== step.stock;

  return (
    <div className="rounded-card bg-surface p-5 min-[821px]:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <EvidenceTag kind="recorded">测试断言</EvidenceTag>
          <span className="font-code text-[.6875rem] text-muted-foreground">tools/phase2.catalog.e2e.mjs · SKU-HIGH-QA @ LOC-QA · 计划单价 1,000,000.00</span>
        </div>
        <div className="flex gap-2">
          <Button disabled={index === 0} onClick={() => setIndex(index - 1)} size="sm" variant="outline">上一步</Button>
          <Button disabled={index === inboundSteps.length - 1} onClick={() => setIndex(index + 1)} size="sm">下一步</Button>
        </div>
      </div>

      <ol aria-label="入库生命周期" className="mt-6 grid grid-cols-7 gap-1">
        {inboundSteps.map((item, position) => (
          <li key={item.id}>
            <button aria-current={position === index ? "step" : undefined} className="group flex w-full flex-col gap-2 text-left" onClick={() => setIndex(position)} type="button">
              <span className={cn("block h-1 w-full rounded-full transition-colors duration-500", position <= index ? "bg-foreground" : "bg-surface-muted")} />
              <span className={cn("hidden text-[.6875rem] leading-4 min-[821px]:block", position === index ? "text-foreground" : "text-muted-foreground")}>{item.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 min-[1024px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[.75rem] text-muted-foreground">第 {index + 1} 步 · {actorLabel[step.actor]}</p>
          <p className="mt-1 text-[clamp(1.4rem,2.2vw,1.9rem)] font-medium leading-tight tracking-[-.03em]">{step.title}</p>
          <p className="mt-4 overflow-x-auto rounded-card bg-surface-raised px-4 py-3 font-code text-[.75rem] leading-5">{step.request}</p>
          <ul className="mt-5 space-y-2 text-[.8125rem] leading-5">
            {step.assertions.map((assertion) => <li className="flex gap-2.5" key={assertion}><span aria-hidden="true" className="mt-px font-code text-success-foreground">✓</span>{assertion}</li>)}
          </ul>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-px self-start overflow-hidden rounded-card bg-border/10">
          <div className="col-span-2 bg-surface-raised px-4 py-4">
            <p className="text-[.6875rem] text-muted-foreground">入库单状态</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {states.map((state) => (
                <span className={cn("rounded-full px-2.5 py-1 font-code text-[.6875rem] transition-colors duration-500", step.state === state ? "bg-foreground text-background" : "border border-border/14 text-muted-foreground")} key={state}>{state}</span>
              ))}
            </div>
          </div>
          <div className="bg-surface-raised px-4 py-4">
            <p className="text-[.6875rem] text-muted-foreground">LOC-QA 上的库存</p>
            <p className={cn("mt-1 text-[2.6rem] font-medium leading-none tracking-[-.05em] tabular-nums transition-colors duration-500", stockChanged && "text-primary")}>{step.stock ?? "—"}</p>
            <p className="mt-1 text-[.6875rem] text-muted-foreground">{step.stock === null ? "与起点相同（未写入）" : stockChanged ? `之前 ${previous?.stock ?? "—"}` : "未变化"}</p>
          </div>
          <div className="bg-surface-raised px-4 py-4">
            <p className="text-[.6875rem] text-muted-foreground">入库金额（快照）</p>
            <p className="mt-1 text-[1.25rem] font-medium leading-tight tabular-nums">{step.amount ?? "null"}</p>
            <p className="mt-1 text-[.6875rem] text-muted-foreground">数量 × 确认时单价</p>
          </div>
        </div>
      </div>
    </div>
  );
}
