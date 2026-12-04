import "server-only";

import { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { cn } from "@/lib/utils";

const groups = [
  { key: "tools", name: "自主 Agent", detail: "模型 + 确定性字段核验 + 三个工具 + 路线复核", lead: true },
  { key: "fixed", name: "固定工作流", detail: "同一模型抽取字段，固定顺序调用工具，不做 Phase 4 新增核验", lead: false },
  { key: "noTools", name: "无工具基线", detail: "同一模型直接回答计划与路线", lead: false },
] as const;

const datasets = [
  { key: "original", name: "原 60 题", detail: "正常 20 · 歧义 10 · 库存或容量 10 · 不可达 10 · 故障注入 10" },
  { key: "holdout", name: "留出 24 题", detail: "跑分前冻结，不同表述、数值、局部修改与故障组合" },
] as const;

const percent = (passed: number, total: number) => (passed / total) * 100;

/** Pass rate per approach as a table with inline bars: identity is the row label, never color alone. */
export function BenchmarkChart() {
  return (
    <div className="grid gap-10 min-[1181px]:grid-cols-2">
      {datasets.map((dataset) => (
        <figure className="min-w-0" key={dataset.key}>
          <figcaption>
            <span className="text-[1.0625rem] font-medium tracking-[-.015em]">{dataset.name}</span>
            <span className="mt-1 block text-[.75rem] leading-5 text-muted-foreground">{dataset.detail}</span>
          </figcaption>
          <table className="mt-4 w-full text-left text-[.8125rem]">
            <thead className="sr-only">
              <tr><th scope="col">方法</th><th scope="col">通过率</th><th scope="col">通过 / 总数</th><th scope="col">平均 / P95 耗时</th></tr>
            </thead>
            <tbody>
              {groups.map((group) => {
                const stats = agentBenchmark.statistics[dataset.key][group.key];
                const value = percent(stats.passed, stats.total);
                return (
                  <tr className="group border-t border-border/10 align-top" key={group.key} title={`${group.name}：${stats.passed}/${stats.total}（${value.toFixed(1)}%），平均 ${stats.meanMs} ms，P95 ${stats.p95Ms} ms`}>
                    <th className="w-[38%] py-3.5 pr-4 font-normal" scope="row">
                      <span className={cn("block font-medium", !group.lead && "text-muted-foreground")}>{group.name}</span>
                      <span className="mt-0.5 block text-[.6875rem] leading-4 text-muted-foreground">{group.detail}</span>
                    </th>
                    <td className="py-3.5 pr-4">
                      <span className="sr-only">{value.toFixed(1)}%</span>
                      <span aria-hidden="true" className="mt-1 block h-2.5 w-full overflow-hidden rounded-[4px] bg-surface-muted">
                        <svg className="block h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
                          {value > 0 ? <rect className={group.lead ? "fill-foreground" : "fill-muted-foreground/45"} height="10" rx="2" width={Math.max(value, 0.8)} x="0" y="0" /> : null}
                        </svg>
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums">
                      <span className={cn("text-[1.25rem] font-medium leading-none tracking-[-.03em]", !group.lead && "text-muted-foreground")}>{stats.passed} / {stats.total}</span>
                      <span className="mt-1 block text-[.6875rem] text-muted-foreground">{value.toFixed(1)}%</span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right font-code text-[.6875rem] leading-5 text-muted-foreground tabular-nums">
                      {stats.meanMs} ms<br />P95 {stats.p95Ms}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </figure>
      ))}
    </div>
  );
}

/** Secondary counts from the same run, for the tool-using approaches only. */
export function BenchmarkCounts() {
  const rows = [
    ["预期工具流", "expectedToolFlows"],
    ["工具调用次数", "toolAttempts"],
    ["瞬时故障恢复", "transientRecoveries"],
    ["持续故障安全终止", "persistentSafeTerminations"],
    ["负例未产生计划", "noPlanOnNegativeCases"],
  ] as const;
  return (
    <div className="overflow-x-auto rounded-card bg-surface">
      <table className="w-full min-w-[36rem] text-left text-[.8125rem] tabular-nums">
        <thead>
          <tr className="border-b border-border/12 text-[.75rem] text-muted-foreground">
            <th className="px-4 py-3 font-normal" scope="col">原 60 题</th>
            {groups.map((group) => <th className="px-4 py-3 text-right font-medium text-foreground" key={group.key} scope="col">{group.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, key]) => (
            <tr className="border-b border-border/10 last:border-0" key={key}>
              <th className="px-4 py-2.5 font-normal text-muted-foreground" scope="row">{label}</th>
              {groups.map((group) => {
                const value = agentBenchmark.statistics.original[group.key][key];
                return <td className="px-4 py-2.5 text-right" key={group.key}>{value === null ? "—" : value}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
