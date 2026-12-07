import "server-only";

import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import { SectionHead } from "@/components/platform/primitives";
import { Button } from "@/components/ui/button";
import { ProjectWorkbench } from "@/features/platform/components/project-workbench";
import { capturedRoute, courses, framePairs, type Comparison } from "./courses";
import { nexusGatewayConfigured } from "../connection";
import { NexusLocalStatus } from "../local-status";
import { CapturedScene } from "./scene";
import { CameraProjection } from "./projection";
import { AlgorithmSteps, FrameComparison, RouteIllustration } from "./interactive";

const chapters = [
  ["demo", "操作与证据"], ["architecture", "技术架构"], ["algorithm", "算法讲解"], ["experiment", "实验对比"], ["implementation", "核心源码"],
];

function Chart({ chart }: { chart: Comparison }) {
  const diverging = chart.rows.some(item => item.value < 0);
  const origin = diverging ? 50 : 0;
  const number = new Intl.NumberFormat("zh-CN");
  return (
    <figure className="space-y-4 rounded-card border border-border/20 bg-surface p-4 sm:p-6">
      <h3 className="font-medium">{chart.title}</h3>
      <dl className="space-y-3">
        {chart.rows.map(({ label, value, note }) => {
          const length = (Math.abs(value) / chart.max) * (diverging ? 50 : 100);
          return (
            <div className="grid grid-cols-[minmax(7rem,1fr)_minmax(3rem,2fr)_3.5rem] items-center gap-2 text-sm sm:gap-4" key={label}>
              <dt className="break-words">{label}{note ? <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span> : null}</dt>
              <dd className="contents">
                <svg aria-hidden className="block h-4 w-full" preserveAspectRatio="none" viewBox="0 0 100 16">
                  <rect className="fill-background" height="16" rx="2" width="100" />
                  <rect className={value < 0 ? "fill-amber-500" : "fill-emerald-600 dark:fill-emerald-400"} height="16" rx="1" width={length} x={value < 0 ? origin - length : origin} />
                  {diverging ? <line className="stroke-foreground/60" x1={origin} x2={origin} y1="0" y2="16" /> : null}
                </svg>
                <span className="text-right font-code tabular-nums">{number.format(value)}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      <figcaption className="text-sm leading-6 text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}

export function DefensePage({ course }: { course: (typeof courses)[number] }) {
  const direct = !nexusGatewayConfigured();
  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 pb-16 pt-5 sm:space-y-16 sm:px-8 sm:pt-8">
      <header className="space-y-5 border-b border-border/25 pb-6">
        <Link className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/projects/nexus" prefetch={false}><ArrowLeft aria-hidden className="size-4" />返回 NEXUS 项目</Link>
        <div className="space-y-3 rounded-card border border-border/20 bg-surface p-6 sm:p-9">
          <p className="text-sm font-medium text-muted-foreground">{course.subject}</p>
          <h1 className="max-w-4xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">{course.title}</h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">{course.intro}</p>
          <ul className="flex flex-wrap gap-2 pt-1">
            {course.focus.map(item => <li className="rounded-full border border-border/25 px-3 py-1 text-xs" key={item}>{item}</li>)}
          </ul>
        </div>
        <nav aria-label="课程讲解顺序" className="flex flex-wrap gap-2">
          {chapters.map(([id, label]) => <Button asChild key={id} size="sm" variant="outline"><a href={"#" + id}>{label}<ArrowDown aria-hidden className="size-3.5" /></a></Button>)}
        </nav>
      </header>

      <section aria-labelledby="demo" className="space-y-4">
        <SectionHead id="demo">操作与证据</SectionHead>
        {direct ? <NexusLocalStatus offline={course.online} /> : null}
        {course.slug === "graphics" ? <CapturedScene source="/showcase/nexus/docs/scene.json" /> : null}
        <h3 className="font-medium">{direct ? "本机直连工作台" : "实时工作台"}</h3>
        <ol className="list-decimal space-y-2 rounded-card border border-border/20 bg-surface py-4 pl-9 pr-5 text-sm leading-6">
          {course.demo.map(step => <li key={step}>{step}</li>)}
        </ol>
        <ProjectWorkbench modules={[course.module]} prefix="/nexus" readyMessage="nexus:aig:ready" navigateMessage="aig:nexus:navigate" />
      </section>

      <section aria-labelledby="architecture" className="space-y-4">
        <SectionHead id="architecture">技术架构</SectionHead>
        <figure className="rounded-card border border-border/20 bg-surface p-4 sm:p-6">
          <ol className="grid gap-3 lg:grid-cols-4 lg:gap-6">
            {course.architecture.map((node, index) => (
              <li className="relative flex min-h-28 flex-col justify-center gap-1 rounded-card border border-border/25 bg-background px-4 py-3" key={node.title}>
                <h3 className="font-medium">{node.title}</h3>
                <p className="break-words font-code text-xs text-muted-foreground">{node.technology}</p>
                <p className="mt-1 text-sm leading-5">{node.responsibility}</p>
                {index > 0 ? <ArrowRight aria-hidden className="absolute -top-3 left-1/2 size-4 -translate-x-1/2 rotate-90 rounded-full bg-surface text-muted-foreground lg:-left-5 lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2 lg:rotate-0" /> : null}
              </li>
            ))}
          </ol>
        </figure>
      </section>

      <section aria-labelledby="algorithm" className="space-y-4">
        <SectionHead id="algorithm">算法讲解</SectionHead>
        <p className="text-sm text-muted-foreground">下方步骤用于回放和讲解。图表与对照帧为已经保存的实验结果。</p>
        <AlgorithmSteps steps={course.steps} values={course.stageValues} />
        {course.slug === "graphics" ? <CameraProjection /> : null}
        {course.slug === "agent" ? (
          <RouteIllustration request="从 A-01 调拨 2 件 SKU-001 到 B-02。" columns={capturedRoute.grid.width} obstacles={capturedRoute.blocked} path={capturedRoute.route} rows={capturedRoute.grid.height} />
        ) : null}
      </section>

      <section aria-labelledby="experiment" className="space-y-4">
        <SectionHead id="experiment">实验对比</SectionHead>
        <div className={course.charts.length > 1 ? "grid gap-3 lg:grid-cols-2" : "grid gap-3"}>
          {course.charts.map(chart => <Chart chart={chart} key={chart.title} />)}
        </div>
        {course.slug === "graphics" ? <FrameComparison comparisons={framePairs} /> : null}
      </section>

      <section aria-labelledby="implementation" className="space-y-4">
        <SectionHead id="implementation">核心源码</SectionHead>
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <figure className="min-w-0 overflow-hidden rounded-card border border-border/20 bg-surface">
            <figcaption className="break-all border-b border-border/20 px-4 py-3 font-code text-xs text-muted-foreground">{course.source.file}</figcaption>
            <div className="overflow-x-auto p-4">
              <pre className="w-max min-w-full font-code text-xs leading-6"><code>
                {course.source.source.split("\n").map((line, index) => (
                  <span className="block" key={index}><span aria-hidden className="mr-4 inline-block min-w-6 select-none text-right text-muted-foreground">{course.source.first + index}</span>{line}</span>
                ))}
              </code></pre>
            </div>
          </figure>
          <ol className="list-decimal space-y-3 rounded-card border border-border/20 bg-surface py-4 pl-9 pr-5 text-sm leading-6">
            {course.discussion.map(point => <li key={point}>{point}</li>)}
          </ol>
        </div>
        <Button asChild size="sm" variant="outline"><a href={course.manualHref} rel="noreferrer" target="_blank">源码及接口索引<ArrowUpRight aria-hidden className="size-4" /></a></Button>
      </section>

      <nav aria-label="其他课程答辩" className="flex flex-wrap gap-2 border-t border-border/25 pt-5">
        {courses.filter(item => item !== course).map(item => (
          <Button asChild key={item.slug} size="sm" variant="outline"><Link href={item.href} prefetch={false}>{item.subject}<ArrowRight aria-hidden className="size-4" /></Link></Button>
        ))}
      </nav>
    </main>
  );
}
