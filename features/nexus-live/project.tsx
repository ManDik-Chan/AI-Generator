import "server-only";

import { ArrowUpRight } from "lucide-react";

import { SectionHead } from "@/components/platform/primitives";
import { Button } from "@/components/ui/button";
import { ProjectWorkbench, type WorkbenchModule } from "@/features/platform/components/project-workbench";
import type { PlatformProject, ProjectDoc } from "@/features/platform/types";

export const NEXUS_PROJECT_SLUG = "nexus";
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
  { name: "项目与运行", items: ["AIG Registry 检查登录、资格与项目成员", "AIG 项目内打开 Vue 工作台"] },
  { name: "库存服务", items: ["Spring MVC → Spring 事务 → MyBatis → MySQL", "操作员与管理员通过各自 NEXUS 会话执行业务"] },
  { name: "模型与路线", items: ["NEXUS WAR 转发到主机上的 Agent", "本地模型、库存及场景工具、服务端 A*"] },
  { name: "场景与渲染", items: ["两端使用同一 scene/v1 契约", "Vue 使用 Canvas 2D 三维投影，原生使用 C++ / OpenGL 3.3"] },
];

export function NexusWorkbench() {
  return <ProjectWorkbench modules={modules} prefix="/nexus" readyMessage="nexus:aig:ready" navigateMessage="aig:nexus:navigate" />;
}

const defense = [
  {
    course: "B/S 项目实训",
    demo: "从商品查询开始，按商品编号筛选，再切换每页条数。回到任务页创建调拨草稿，展示服务器生成的路线、任务状态和库存预留。",
    discuss: "Vue 把筛选条件写入路由，服务端执行分页。请求返回较慢时，工作台会取消过时的读取，防止旧结果覆盖当前页面。",
    result: "实测将 2 件 SKU-001 从 A-01 调到 B-02，审批和模拟器过账后，源库位从 24 变为 22，目标库位从 5 变为 7。反向调拨恢复了实验库存。",
    question: "为什么客户端校验和服务端校验都存在？前者给出即时反馈，后者负责授权、参数约束和最终数据一致性。",
    manual: "warehouse.md",
  },
  {
    course: "软件框架技术（SSM）",
    demo: "展示仓库、商品与入库单的维护。先建入库草稿，确认后核对库存增量，再冲销并核对恢复。最后打开「统计分析」，逐一查看课程指定的四项统计。",
    discuss: "Spring MVC 接收请求，Spring 事务保护入库单和库存的联动，MyBatis 执行查询与更新。已有记录的写入使用 If-Match 校验修订号。",
    result: "已验证三笔入库确认与冲销，仓内最小值、均值、最大值为 99,999.99、100,000.00、100,000.01。高于仓库均值与高于 100 万的仓库各有 1 个，入库均额覆盖高于、等于、低于 10 万三种情况。",
    question: "如果另一个人先保存了同一条记录，怎么办？服务端返回 412，界面显示最新修订，操作者核对后再提交。",
    manual: "ssm.md",
  },
  {
    course: "人工智能应用",
    demo: "使用操作员账号提交一个新调拨请求。打开工具时间线，核对货品、数量、库位及 A* 路线。再追问修改数量，查看与原计划的关联，确认后才创建调拨任务。",
    discuss: "本机 Qwen2-7B 解析任务。Agent 调用库存查询、场景读取和路径规划工具，服务端校验路线与容量；执行由调拨任务生命周期接管。",
    result: "一次真实请求约 1.74 秒生成了 6 步路线，规划前后的库存一致。答辩手册另附原始题集、留出题集和无工具对照结果。",
    question: "模型可以直接写库存吗？模型只生成和修订计划，写入需要操作员明确确认，库存过账依赖原有审批和执行权限。",
    manual: "agent.md",
  },
  {
    course: "计算机图形学",
    demo: "在实时场景中旋转、缩放并选择库位，载入一笔调拨查看路径。下载场景 JSON，用 Nexus.exe --scene nexus-scene.json 打开原生程序，演示相机、动画以及固定条件下的渲染对照。",
    discuss: "网页用 Canvas 2D 绘制三维投影，原生 C++ 程序用 OpenGL 3.3 绘制同一份 scene/v1 数据。原生工程展示父子变换、Phong 光照、纹理、深度、阴影和透明。",
    result: "AIG 实时场景已用原生程序验证。资产标签里的基准帧、单变量对照和帧缓冲哈希用于解释实验结果。",
    question: "两端如何验证对应关系？使用同一份场景 JSON，核对网格及障碍坐标、任务编号和路径点，分别展示各自的渲染结果。",
    manual: "graphics.md",
  },
];

export function NexusDefense() {
  return (
    <section aria-labelledby="nexus-defense" className="space-y-5">
      <SectionHead id="nexus-defense">四科答辩</SectionHead>
      <p className="max-w-3xl text-sm text-muted-foreground">
        NEXUS 以仓储调拨为主线。先用同一笔业务讲清工作台、库存事务、智能规划与现场渲染，再按课程要求分别演示。
      </p>
      <div className="grid gap-2 lg:grid-cols-2">
        {defense.map(({ course, demo, discuss, result, question, manual }) => (
          <section className="rounded-card bg-surface p-5" key={course}>
            <h3 className="mb-3 text-base font-medium">{course}</h3>
            <dl className="space-y-3 text-sm leading-6">
              {[["现场操作", demo], ["实现讲解", discuss], ["验收结果", result], ["常见追问", question]].map(([label, content]) => (
                <div key={label}>
                  <dt className="font-medium">{label}</dt>
                  <dd className="text-muted-foreground">{content}</dd>
                </div>
              ))}
            </dl>
            <a className="link-grow mt-4 inline-flex items-center gap-1 text-sm" href={`${evidenceRoot}/docs/${manual}`} rel="noreferrer" target="_blank">
              打开对应源码手册<ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          </section>
        ))}
      </div>
      <Button asChild variant="outline"><a href="#runs">打开运行工作台</a></Button>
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
      <p className="text-caption">冻结实验记录对应 C++ / OpenGL 3.3 工程。工作台的交互场景从当前仓储 API 读取 scene/v1 数据。</p>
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
