import Image from "next/image";

import { FrameScrubber } from "@/features/nexus-showcase/components/frame-scrubber";
import { Chapter, EvidenceTag, ModuleHeader, ModulePager, ShowcaseFigure, SourceRef, pageFrame } from "@/features/nexus-showcase/components/parts";
import { RenderComparison } from "@/features/nexus-showcase/components/render-comparison";
import { RouteGrid } from "@/features/nexus-showcase/components/route-grid";
import { comparisons, formulas, frameRows, nativeRun, sceneTree, sequenceHashes, sequenceTimes } from "@/features/nexus-showcase/data/graphics";
import { scene } from "@/features/nexus-showcase/data/scene";
import { moduleBySlug } from "@/features/nexus-showcase/modules";
import { cn } from "@/lib/utils";

const { module } = moduleBySlug("digital-twin");

/** The sample task path in warehouse-demo.json, as the native renderer animates it. */
const samplePath = [[2, 3], [2, 2], [3, 2], [4, 2], [5, 2], [5, 3], [5, 4]] as const;

const format = new Intl.NumberFormat("zh-CN");

const controls: [string, string][] = [
  ["1 – 4", "全景 · 第一个转角 · 透明目标 · 跟随 AGV"],
  ["F1 – F8", "深度 · Phong · 纹理 · 线性路径 · 不透明 · 阴影 · 光源位置 · 层次分解"],
  ["拖拽 / 方向键", "环绕视角"],
  ["滚轮 / ↑ ↓", "缩放（有钳制）"],
  ["空格 · R · Esc", "暂停 · 重置播放 · 退出"],
];

export function NexusDigitalTwin() {
  return (
    <div className={pageFrame}>
      <ModuleHeader module={module} />

      <figure className="enter-media -mt-2">
        <div className="overflow-hidden rounded-card bg-[#0f131a]">
          <Image unoptimized alt="原生 OpenGL 渲染：跟随视角下的 AGV，车体、车轮、升降台与货物，货架和地面阴影" className="block h-auto w-full" height={900} priority sizes="100vw" src="/showcase/nexus/native/hierarchy-baseline.webp" width={1600} />
        </div>
        <figcaption className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground">
          <EvidenceTag kind="recorded">原生渲染</EvidenceTag>
          <span className="font-code">Nexus.exe --verify --camera hierarchy --size 1920x1080 --time 0.75</span>
          <span>· 帧哈希 <span className="font-code">{frameRows.find((row) => row.camera === "hierarchy" && row.experiment === "baseline")?.frameHash}</span></span>
        </figcaption>
      </figure>

      <div className="mt-20 space-y-20 min-[1024px]:mt-28 min-[1024px]:space-y-28">
        <Chapter id="native" index="01" lead="本页所有三维画面都来自原生程序的帧缓冲读回。浏览器不运行 OpenGL 程序；下方唯一的浏览器图示会单独标出。" title="原生实现">
          <dl className="grid gap-px overflow-hidden rounded-card bg-border/10 text-[.8125rem] min-[640px]:grid-cols-2">
            {[
              ["程序", "graphics/Nexus.sln · Release x64 · 静态链接 GLFW 与 MSVC 运行库"],
              ["图形 API", `${nativeRun.gl} · GLAD · GLM`],
              ["场景", nativeRun.scene],
              ["可执行文件 SHA-256", `${nativeRun.exeSha256.slice(0, 16)}…`],
              ["本次复现", `${nativeRun.gpu} · 2026-12-03`],
              ["自检", nativeRun.verified.join("；")],
            ].map(([label, value]) => <div className="bg-surface px-4 py-3" key={label}><dt className="text-[.6875rem] text-muted-foreground">{label}</dt><dd className="mt-1 leading-5">{value}</dd></div>)}
          </dl>
          <div className="mt-10 grid gap-8 min-[1024px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p className="text-[.75rem] text-muted-foreground">交互（原生窗口）</p>
              <dl className="mt-3 border-t border-foreground">
                {controls.map(([key, action]) => <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 border-b border-border/12 py-2.5 text-[.8125rem]" key={key}><dt className="font-code text-[.75rem]">{key}</dt><dd>{action}</dd></div>)}
              </dl>
            </div>
            <div>
              <p className="text-[.75rem] text-muted-foreground">同一份场景 JSON</p>
              <div className="mt-3 overflow-hidden rounded-card">
                <RouteGrid scene={scene} highlight={["A-01", "B-02"]} path={samplePath} title="warehouse-demo.json 的样例任务路径：A-01 到 B-02，6 步" />
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="illustration" />按 <SourceRef>warehouse-demo.json</SourceRef> 重画的二维平面：服务端 A* 与原生渲染读的是同一份数据。</p>
            </div>
          </div>
        </Chapter>

        <Chapter id="hierarchy" index="02" lead="场景是一棵变换树。车轮和升降台挂在车体下，货物挂在升降台下，所以车体移动时它们跟着移动，分解模式也只改局部高度。" title="几何与场景层次">
          <div className="grid gap-8 min-[1181px]:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <ol className="border-t border-foreground">
              {sceneTree.map((node) => (
                <li className={cn("flex items-baseline gap-3 border-b border-border/12 py-2.5", node.depth === 0 && "font-medium")} key={node.name}>
                  <span aria-hidden="true" className="shrink-0 font-code text-[.75rem] text-muted-foreground">{node.depth === 0 ? "■" : `${"  ".repeat(node.depth - 1)}└`}</span>
                  <span className={cn("min-w-0", node.depth === 2 && "pl-3", node.depth === 3 && "pl-6")}>
                    <span className="block font-code text-[.8125rem]">{node.name}</span>
                    <span className="block text-[.75rem] leading-5 text-muted-foreground">{node.detail}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="grid content-start gap-6 min-[640px]:grid-cols-2 min-[1181px]:grid-cols-1">
              <ShowcaseFigure alt="跟随视角基线：升降台与货物贴在车体上" caption="基线：升降台与货物在车体上。" height={900} kind="recorded" source="hierarchy-baseline · 0.75 s" src="/showcase/nexus/native/hierarchy-baseline.webp" width={1600} frameClassName="bg-[#0f131a]" />
              <ShowcaseFigure alt="跟随视角分解：升降台与货物竖直分离，仍随车体移动" caption={`F8 分解：同一棵树只改局部高度；${format.format(169178)} 像素改变。`} height={900} kind="recorded" source="hierarchy-exploded · 0.75 s" src="/showcase/nexus/native/hierarchy-exploded.webp" width={1600} frameClassName="bg-[#0f131a]" />
            </div>
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>graphics/src/SceneGraph.cpp · buildSceneGraph · robot · SceneNode::collect @ ffd1d54</SourceRef></p>
        </Chapter>

        <Chapter id="animation" index="03" lead="AGV 按名义 1.35 格 / 秒沿服务端离散路线移动，转角用同一可通行格内的二次 Bézier 圆角，到终点后循环。下面是固定时间点的原生帧。" title="车辆动画">
          <FrameScrubber sequenceHashes={sequenceHashes} sequenceTimes={sequenceTimes} />
        </Chapter>

        <Chapter id="comparisons" index="04" lead="每一组固定相机、场景、时间与分辨率，只切换一个变量，并逐像素比较两帧。拖动分界线看两帧的差别。" title="受控渲染对照">
          <RenderComparison comparisons={comparisons} frameRows={frameRows} nativeRun={nativeRun} />
          <div className="mt-10 overflow-x-auto rounded-card bg-surface">
            <table className="w-full min-w-[44rem] text-left text-[.8125rem] tabular-nums">
              <thead>
                <tr className="border-b border-border/12 text-[.75rem] text-muted-foreground">
                  {["相机", "实验", "t / s", "几何像素", "改变像素", "占整帧", "帧哈希"].map((head) => <th className="px-4 py-3 font-normal" key={head} scope="col">{head}</th>)}
                </tr>
              </thead>
              <tbody>
                {frameRows.map((row) => (
                  <tr className="border-b border-border/10 last:border-0" key={row.camera + row.experiment}>
                    <td className="px-4 py-2 font-code text-[.75rem]">{row.camera}</td>
                    <td className={cn("px-4 py-2 font-code text-[.75rem]", row.experiment === "baseline" && "text-muted-foreground")}>{row.experiment}</td>
                    <td className="px-4 py-2">{row.timeSeconds.toFixed(2)}</td>
                    <td className="px-4 py-2">{format.format(row.geometryPixels)}</td>
                    <td className="px-4 py-2">{format.format(row.changedPixels)}</td>
                    <td className="px-4 py-2">{((row.changedPixels / nativeRun.totalPixels) * 100).toFixed(2)}%</td>
                    <td className="px-4 py-2 font-code text-[.75rem]">{row.frameHash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded">12 / 12 帧哈希复现</EvidenceTag><SourceRef>evidence/phase-4/graphics/frame-differences.csv · tools/Measure-NexusGraphics.ps1</SourceRef></p>
        </Chapter>

        <Chapter id="lighting" index="05" lead="着色器采用列向量与逆转置法线矩阵；阴影来自光源方向的正交深度图，3×3 PCF 采样。" title="光照、阴影与透明">
          <dl className="border-t border-foreground">
            {formulas.map(([name, formula]) => (
              <div className="grid gap-1 border-b border-border/12 py-3 min-[821px]:grid-cols-[10rem_minmax(0,1fr)] min-[821px]:gap-6" key={name}>
                <dt className="text-[.8125rem] text-muted-foreground">{name}</dt>
                <dd className="font-code text-[.875rem]">{formula}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>graphics/src/Renderer.cpp · vertexSource · shadowAmount · Renderer::draw · evidence/phase-4/technical-evidence.md</SourceRef></p>
        </Chapter>
      </div>

      <ModulePager slug="digital-twin" />
      <div className="h-24" />
    </div>
  );
}
