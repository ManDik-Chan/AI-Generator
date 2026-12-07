import "server-only";

import Link from "next/link";
import { courses } from "./defense/courses";
import { ArrowUpRight } from "lucide-react";

import { SectionHead } from "@/components/platform/primitives";
import { Button } from "@/components/ui/button";
import { ProjectWorkbench, type WorkbenchModule } from "@/features/platform/components/project-workbench";
import type { PlatformProject, ProjectDoc } from "@/features/platform/types";

import { nexusGatewayConfigured } from "./connection";
import { NexusLocalStatus } from "./local-status";
const evidenceRoot = "/showcase/nexus";

const modules: WorkbenchModule[] = [
  { label: "仓储作业", description: "库存与商品查询、调拨计划、任务审批与跟踪。", path: "/overview" },
  { label: "SSM 库存业务", description: "仓库、商品、入库单及库存事务，在「统计分析」查看四项统计。", path: "/stock-records" },
  { label: "AI 智能调度", description: "用操作员账号提交新任务，查看模型、工具轨迹和 A* 路线。", path: "/agent" },
  { label: "计算机图形学", description: "在 Canvas 2D 中实时旋转、缩放和检查三维场景。", path: "/simulation" },
];

const manuals = [
  ["warehouse.md", "B/S 仓储作业", "Vue 路由、登录与角色、目录和工作台调用链。"],
  ["ssm.md", "SSM 库存业务", "Spring 事务、MyBatis SQL、入库确认与冲销及四项统计。"],
  ["agent.md", "AI 智能调度", "本机模型、工具、人工确认、A* 和实验。"],
  ["graphics.md", "计算机图形学", "原生 OpenGL 源码、场景坐标和单变量对照实验。"],
  ["source-index.md", "四科接口与源码总索引", "API、函数、源码位置和验收用例。"],
  ["experiments.md", "原生渲染实验", "原生程序参数、复现命令和对照口径。"],
];

export const nexusDocs: ProjectDoc[] = manuals.map(([file, title, summary]) => ({
  title, summary, href: `${evidenceRoot}/docs/${file}`, kind: "reference", language: file === "experiments.md" ? "中英" : "中文",
}));

export const nexusArchitecture: PlatformProject["architecture"] = [
  { name: "项目与运行", items: ["AIG Registry 检查登录、资格与项目成员", "AIG 托管 Vue 控制台，浏览器直连本机 NEXUS"] },
  { name: "库存服务", items: ["Spring MVC → Spring 事务 → MyBatis → MySQL", "操作员与管理员通过各自 NEXUS 会话执行业务"] },
  { name: "模型与路线", items: ["NEXUS WAR 转发到主机上的 Agent", "本地模型、库存及场景工具、服务端 A*"] },
  { name: "场景与渲染", items: ["两端使用同一 scene/v1 契约", "Vue 使用 Canvas 2D 三维投影，原生使用 C++ / OpenGL 3.3"] },
];

export function NexusWorkbench() {
  return <div className="space-y-3">
    {nexusGatewayConfigured() ? null : <NexusLocalStatus offline="四科答辩仍可查看已记录的证据及可操作的仓库场景。" />}
    <ProjectWorkbench modules={modules} prefix="/nexus" readyMessage="nexus:aig:ready" navigateMessage="aig:nexus:navigate" />
  </div>;
}

export function NexusDefenseEntry() {
  return <Button asChild variant="outline"><a href="#docs">进入四科答辩<ArrowUpRight aria-hidden className="size-4" /></a></Button>;
}

export function NexusDefense() {
  return (
    <section aria-labelledby="nexus-defense" className="space-y-4">
      <SectionHead id="nexus-defense">四科答辩</SectionHead>
      <ul className="divide-y divide-border/20 rounded-card border border-border/20 bg-surface">
        {courses.map(course => (
          <li key={course.slug}>
            <Link className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-background sm:px-5" href={course.href} prefetch={false}>
              <span><span className="block font-medium">{course.subject}</span><span className="mt-1 block text-sm text-muted-foreground">{course.title}</span></span>
              <ArrowUpRight aria-hidden className="size-4 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const figures = [
  ["native/overview-baseline.webp", "原生框架基准帧"],
  ["native/overview-no-shadows.webp", "关闭阴影对照帧"],
  ["native/route-baseline.webp", "原生调拨路线帧"],
  ["native/route-linear-path.webp", "线性插值对照帧"],
  ["docs/frame-differences.csv", "原生帧差与哈希记录"],
];

export function NexusEvidence() {
  return (
    <section className="space-y-4">
      <SectionHead>原生 OpenGL 实验资源</SectionHead>
      <p className="text-caption">冻结实验记录对应 C++ / OpenGL 3.3 工程。四科答辩中的网页场景使用已保存的 scene/v1 数据。</p>
      <ul className="flex flex-wrap gap-2">
        {figures.map(([path, label]) => (
          <li key={path}><Button asChild size="sm" variant="outline"><a href={`${evidenceRoot}/${path}`} rel="noreferrer" target="_blank">
            {label}<ArrowUpRight aria-hidden className="size-3.5" />
          </a></Button></li>
        ))}
      </ul>
    </section>
  );
}
