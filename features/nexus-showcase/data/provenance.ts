import "server-only";

/*
 * Where every figure on the NEXUS showcase comes from. NEXUS lives in its own repository
 * (local checkout "Finaltest", branch claude/nexus-phase5b). Nothing here is fetched at
 * runtime: the pages are static and quote frozen evidence by commit, file and hash.
 */

export const NEXUS_EVIDENCE_COMMIT = "d38d028";

/** The three kinds of material the showcase uses, always labeled on the page. */
export type EvidenceKind = "live" | "recorded" | "illustration";

export const evidenceKinds: Record<EvidenceKind, { label: string; detail: string }> = {
  live: { label: "实时", detail: "页面此刻向 NEXUS 服务发出的请求；只有部署了 /nexus/ 入口时才可用。" },
  recorded: { label: "记录", detail: "冻结版本在真实运行中留下的截图、日志、渲染帧或逐题结果，原样引用。" },
  illustration: { label: "浏览器示意", detail: "本页用记录数据在浏览器中重画的图示，不是 NEXUS 的实现本身。" },
};

export const release = {
  name: "NEXUS 2.0.0-rc.1",
  build: "dae77b9",
  contract: "2.0.0",
  console: "0.5.0-rc.2",
  frozenPhase4: "ffd1d54",
  phase5bEvidence: NEXUS_EVIDENCE_COMMIT,
} as const;

export const stack = [
  ["控制台", "Vue 3 · TypeScript · Vite（独立构建，部署在 /nexus/）"],
  ["服务", "Spring MVC 5 · Spring 事务 · MyBatis XML · PageHelper"],
  ["存储", "MySQL 8.4 · InnoDB · 迁移 001–007"],
  ["调度 Agent", "Node.js · node-llama-cpp · Qwen2-7B-Instruct Q4_K_M（本机推理）"],
  ["原生渲染", "C++17 · GLFW 3.4 · GLAD · GLM · OpenGL 3.3 Core"],
] as const;

/** Paths inside the NEXUS repository, quoted with the frozen commit they were indexed at. */
export function nexusSource(path: string, anchor?: string) {
  return { path, anchor, commit: release.frozenPhase4 };
}
