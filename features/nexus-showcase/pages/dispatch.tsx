
import { BenchmarkChart, BenchmarkCounts } from "@/features/nexus-showcase/components/benchmark-chart";
import { LiveConsoleProbe } from "@/features/nexus-showcase/components/live-console-probe";
import { Chapter, EvidenceLegend, EvidenceTag, ModuleHeader, ModulePager, ShowcaseFigure, SourceRef, pageFrame } from "@/features/nexus-showcase/components/parts";
import { TraceReplay } from "@/features/nexus-showcase/components/trace-replay";
import { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { scene } from "@/features/nexus-showcase/data/scene";
import { moduleBySlug } from "@/features/nexus-showcase/modules";

const { module } = moduleBySlug("dispatch");

const pipeline = [
  ["model", "decision", "本机模型读请求，只决定下一步：查库存、要补充，或拒绝。"],
  ["check", "verify_requested_fields", "程序核对四个字段与原话一致；追问时只覆盖用户明确改动的字段。"],
  ["tool", "query_inventory", "读源仓位可用量，按真实可用量判定是否足够。"],
  ["tool", "get_scene", "读仓库地面布局。"],
  ["tool", "plan_route", "请求服务端 A* 路线预览，不预留、不写入。"],
  ["check", "verify_route", "独立 BFS 复核最短步数、起终点、邻接、边界和障碍；通过后直接返回。"],
];

const errors: [string, string][] = [
  ["MISSING_DETAILS", "缺少源、目标、商品或数量：要求补充，保留已理解的部分"],
  ["INSUFFICIENT_STOCK", "可用量不足：查库存后拒绝，不规划路线"],
  ["ROUTE_UNREACHABLE", "A* 无路可走：安全终止，不给计划"],
  ["DATABASE_UNAVAILABLE", "工具返回 503：瞬时故障重试，持续故障安全终止"],
  ["Gateway 503 / 502 / 504", "worker 未启动、异常或超时：控制台给出说明，不暴露内部细节"],
];

export function NexusDispatch() {
  const { statistics: stats, hardware, parameters } = agentBenchmark;
  return (
    <div className={pageFrame}>
      <ModuleHeader module={module}>
        <EvidenceLegend />
      </ModuleHeader>

      <div className="space-y-20 min-[1024px]:space-y-28">
        <Chapter id="results" index="01" lead={`三种方法共用同一个模型文件、同一评分标准，按问题轮换顺序，每次推理新建会话。评分要求正确的状态与错误码且没有计划，或者完整正确的参数与最短合法路径；工具组还检查所需工具与故障重试。`} title="基准结果">
          <BenchmarkChart />
          <div className="mt-10"><BenchmarkCounts /></div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground">
            <EvidenceTag kind="recorded">冻结跑分</EvidenceTag>
            <SourceRef>{agentBenchmark.source} · sha256 {agentBenchmark.sourceSha256.slice(0, 12)}… · commit {agentBenchmark.commit.slice(0, 7)}</SourceRef>
          </p>
          <dl className="mt-8 grid gap-px overflow-hidden rounded-card bg-border/10 text-[.8125rem] min-[640px]:grid-cols-2 min-[1181px]:grid-cols-4">
            {[
              ["模型", `${agentBenchmark.model} · GGUF ${agentBenchmark.ggufSha256.slice(0, 8)}…`],
              ["推理", `${parameters.gpuBackend} · ${parameters.gpuLayers} 层 · 上下文 ${parameters.contextSize} · temperature ${parameters.temperature}`],
              ["硬件", `${hardware.cpu} · ${hardware.gpu[0]}`],
              ["留出集", `22 / 24：两题在工具调用前把“改数量”误判为越界`],
            ].map(([label, value]) => <div className="bg-surface px-4 py-3" key={label}><dt className="text-[.6875rem] text-muted-foreground">{label}</dt><dd className="mt-1 text-[.75rem] leading-5">{value}</dd></div>)}
          </dl>
          <p className="mt-6 max-w-[46rem] text-[.8125rem] leading-6 text-muted-foreground">
            自主组在原 {stats.original.tools.total} 题达到 95% 的目标，留出集 {((stats.holdout.tools.passed / stats.holdout.tools.total) * 100).toFixed(1)}% 尚未达到。留出题由同一作者在跑分前设计并冻结，使用同一模拟仓库，没有在外部数据或第二台机器上验证。两条失败保留在正式分数与原始 trace 中，可在下方回放。
          </p>
        </Chapter>

        <Chapter id="replay" index="02" lead="选一道题，逐步回放冻结跑分里记录的真实工具调用：每一步的名称、输入、结果与耗时都来自原始 trace。回放不调用任何模型或接口。" title="工具调用回放">
          <TraceReplay cases={agentBenchmark.cases} model={agentBenchmark.model} temperature={parameters.temperature} scene={scene} />
        </Chapter>

        <Chapter id="pipeline" index="03" lead="模型只做一件事：理解请求并选下一步。字段、库存、容量和路线都由程序和服务端核对，所以模型说错时会被拦下，而不是被执行。" title="一次请求的六步">
          <ol className="border-t border-foreground">
            {pipeline.map(([kind, name, detail], index) => (
              <li className="grid gap-2 border-b border-border/12 py-4 min-[821px]:grid-cols-[3rem_5rem_14rem_minmax(0,1fr)] min-[821px]:gap-4" key={name}>
                <span className="font-code text-[.75rem] text-muted-foreground">{index + 1}</span>
                <span className="font-code text-[.6875rem] uppercase tracking-[.06em] text-muted-foreground">{kind}</span>
                <span className="font-code text-[.8125rem]">{name}</span>
                <span className="text-[.8125rem] leading-6">{detail}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>agent/planner.mjs · runPlanner · resolveInput · validateRoute @ ffd1d54</SourceRef></p>
        </Chapter>

        <Chapter id="live-run" index="04" lead="下图是 Phase 5-B 在宿主入口替身下、连接真实模型时截取的一次实时运行：第一句缺少细节，Agent 要求补充；追问后给出计划。创建任务仍需要人点按钮。" title="追问与人工确认">
          <div className="grid gap-8 min-[1181px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <ShowcaseFigure
              alt="NEXUS Agent 页面：一次需要补充的运行、一次追问后的计划、六步工具时间线、控制台复核和“Create transfer task…”按钮"
              caption="实时运行的截图：“Needs more detail”→ 追问 → “Plan ready”。右侧的复核由控制台再读一次库存与路线，最后一步“Create transfer task…”只能由人触发。"
              frameClassName="max-h-[52rem] overflow-y-auto premium-scrollbar"
              height={1843}
              kind="recorded"
              source="docs/frontend/evidence/phase-5b/04-agent-plan-under-host.png · qwen2-7b-instruct-q4_k_m · 2026-12-03"
              src="/showcase/nexus/console/p5b-04-agent-plan-under-host.webp"
              width={1440}
            />
            <div className="min-w-0 space-y-8">
              <div>
                <p className="text-[1.125rem] font-medium tracking-[-.015em]">人在回路中</p>
                <ul className="mt-3 space-y-2.5 text-[.8125rem] leading-6">
                  {["Agent 只有读工具：运行期间所有演示表的校验和前后一致（已验证）", "计划之后，控制台用当前会话再查一次库存、容量与路线", "创建任务需要操作员点击并带上幂等键；同键重试只产生一个任务", "已撤销的令牌、同一用户的另一个会话都读不到这次运行"].map((item) => <li className="flex gap-2.5" key={item}><span aria-hidden="true" className="mt-[.55rem] size-1.5 shrink-0 rounded-full bg-primary" />{item}</li>)}
                </ul>
              </div>
              <div>
                <p className="text-[1.125rem] font-medium tracking-[-.015em]">出错时</p>
                <dl className="mt-3 border-t border-border/12">
                  {errors.map(([code, detail]) => (
                    <div className="border-b border-border/12 py-2.5" key={code}>
                      <dt className="font-code text-[.75rem]">{code}</dt>
                      <dd className="mt-0.5 text-[.8125rem] leading-5 text-muted-foreground">{detail}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-[.6875rem] text-muted-foreground"><SourceRef>evidence/phase-5b/logs/catalog-agent-api.txt · agent-faults-browser.txt</SourceRef></p>
              </div>
            </div>
          </div>
        </Chapter>

        <Chapter id="live" index="05" lead="实时运行需要 NEXUS WAR、本机 worker 与模型文件在同一台获批的主机上，并通过 /nexus/ 入口接入。AIG 不托管模型，本页不会代替它发出推理请求。" title="实时运行">
          <LiveConsoleProbe label="打开实时 Agent" path="/nexus/agent" />
        </Chapter>
      </div>

      <ModulePager slug="dispatch" />
      <div className="h-24" />
    </div>
  );
}
