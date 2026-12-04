import "server-only";

import { SequenceReplay, type ReplayExample } from "@/components/showcase/sequence-replay";
import { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { scene } from "@/features/nexus-showcase/data/scene";
import { cn } from "@/lib/utils";
import { EvidenceTag } from "./parts";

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


const cases = agentBenchmark.cases.map((current): ReplayExample => {
  const { model, parameters: { temperature } } = agentBenchmark;
  const trace = current.trace;
  const plan = current.tools.plan;
  const routeIndex = trace.findIndex((step) => step.name === "plan_route" && step.outcome === "ok");
  const input = (trace.find((step) => "input" in step && step.input) as {
    input?: { sourceLocationId?: string; targetLocationId?: string };
  } | undefined)?.input;
  const meta = caseLabels[current.id];

  return {
    key: current.id + current.dataset,
    title: meta?.title ?? current.id,
    note: meta?.note,
    caption: `${current.dataset === "holdout" ? "留出" : "原题"} · ${current.id}`,
    passed: current.tools.pass,
    highlight: input ? [input.sourceLocationId ?? "", input.targetLocationId ?? ""] : [],
    route: plan && routeIndex !== -1 ? {
      path: plan.path,
      title: `记录的 A* 路线：${plan.steps} 步`,
      revealAt: routeIndex + 1,
    } : null,
    steps: trace.map((step) => {
      const code = "code" in step ? step.code : undefined;
      return {
        sequence: step.sequence,
        kind: step.kind,
        name: step.name,
        label: stepText[step.name]?.label ?? step.name,
        detail: stepText[step.name]?.detail,
        failed: step.outcome !== "ok",
        code,
        codeDescription: code ? codeText[code] : undefined,
        input: "input" in step ? describeCall(step.input) : null,
        attempt: "attempt" in step ? step.attempt : undefined,
        durationMs: step.durationMs,
      };
    }),
    intro: (
      <>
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
      </>
    ),
    result: (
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
    ),
  };
});

export function TraceReplay() {
  const { width, height, blocked, locations } = scene;
  return (
    <SequenceReplay cases={cases} scene={{ width, height, blocked, locations }}
      defaultGridTitle="warehouse-demo 地面布局"
      gridCaption={<p className="mt-2 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="illustration" />用记录的路线坐标重画的地面，不是原生渲染。</p>}
    />
  );
}
