import "server-only";

import { MANIFEST_SCHEMA_VERSION } from "@/features/platform/manifest";
import { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { release } from "@/features/nexus-showcase/data/provenance";
import { SHOWCASE_BASE, showcaseModules } from "@/features/nexus-showcase/modules";
import { NEXUS_PROJECT_SLUG } from "@/features/nexus-showcase/project";

/*
 * The first draft the owner saves for the Registry project `nexus` (through the existing
 * draft editor, under their own session). It only describes what the four experiences show
 * and where the evidence lives. No Registry assets are referenced: the WebP evidence ships with
 * the app, and asset quarantine/approval is not enabled, so no claim is marked EXPERIMENT_VERIFIED.
 */
export function nexusDraftPayload(projectId: string) {
  const { original, holdout } = agentBenchmark.statistics;
  return {
    manifest: {
      schemaVersion: MANIFEST_SCHEMA_VERSION,
      projectId,
      slug: NEXUS_PROJECT_SLUG,
      version: "1.0.0",
      name: "NEXUS 仓储智能调度",
      summary: "一个仓库的四种工程视角：仓储作业工作台、SSM 事务型库存服务、用本机模型规划调拨的智能调度 Agent，以及读取同一份场景数据的原生 OpenGL 数字孪生。",
      category: "software",
      visibility: "PRIVATE",
      integration: { mode: "SHOWCASE" },
      capabilities: ["presentation.read"],
      researchClaims: [
        { topic: "库存一致性", status: "SOURCE_IMPLEMENTED", evidenceAssetIds: [],
          description: "入库确认、冲销与调拨完成在单个 Spring 事务内完成；断连与注入故障时完整回滚（Phase 4 冻结证据 backend-regression.txt）。" },
        { topic: "调度 Agent 基准", status: "DOCUMENTED", evidenceAssetIds: [], modelVersion: agentBenchmark.model,
          description: `原 ${original.tools.total} 题自主 Agent ${original.tools.passed}/${original.tools.total}、固定工作流 ${original.fixed.passed}/${original.fixed.total}、无工具 ${original.noTools.passed}/${original.noTools.total}；留出 ${holdout.tools.total} 题 ${holdout.tools.passed}/${holdout.tools.total}（agent-benchmark.json，提交 ${agentBenchmark.commit.slice(0, 7)}）。` },
        { topic: "原生渲染复现", status: "DOCUMENTED", evidenceAssetIds: [],
          description: "冻结的 Nexus.exe 重新渲染 12 帧 1080p 画面，帧哈希与 frame-differences.csv 逐一一致。" },
      ],
    },
    presentation: {
      schemaVersion: MANIFEST_SCHEMA_VERSION,
      projectId,
      version: "1.0.0",
      title: "NEXUS 仓储智能调度",
      sections: [
        { id: "overview", kind: "MARKDOWN", title: "项目总览", sourceAssetIds: [],
          body: `${release.name}（build ${release.build}，接口契约 ${release.contract}）。四个技术体验在 ${SHOWCASE_BASE} 下独立打开；每个数字、截图与渲染帧都注明冻结证据出处，浏览器重画的示意图单独标出。` },
        ...showcaseModules.map((module) => ({
          id: module.slug, kind: "MARKDOWN" as const, title: `${module.index} ${module.name}`, sourceAssetIds: [],
          body: `${module.summary}\n\n${module.outcome}。\n\n打开：${module.href}`,
        })),
      ],
    },
    documentation: [],
  };
}
