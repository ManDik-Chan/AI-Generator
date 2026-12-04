import "server-only";

import { Stepper } from "@/components/showcase/stepper";
import { inboundSteps } from "@/features/nexus-showcase/data/inventory";
import { cn } from "@/lib/utils";
import { EvidenceTag } from "./parts";

const actorLabel = { operator: "操作员", admin: "管理员", system: "测试" } as const;
const states = ["DRAFT", "CONFIRMED", "REVERSED"] as const;

const steps = inboundSteps.map((step, index) => {
  const previous = index > 0 ? inboundSteps[index - 1] : null;
  const stockChanged = previous && previous.stock !== step.stock;
  return { id: step.id, title: step.title, content: (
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
  ) };
});

export function InboundStepper() {
  return (
    <Stepper
      label="入库生命周期"
      steps={steps}
      header={<>
          <EvidenceTag kind="recorded">测试断言</EvidenceTag>
          <span className="font-code text-[.6875rem] text-muted-foreground">tools/phase2.catalog.e2e.mjs · SKU-HIGH-QA @ LOC-QA · 计划单价 1,000,000.00</span>
      </>}
    />
  );
}
