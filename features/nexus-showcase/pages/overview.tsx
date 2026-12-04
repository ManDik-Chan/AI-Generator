import "server-only";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { Kicker, LoopArrow, delay } from "@/components/platform/primitives";
import { EvidenceLegend, EvidenceTag, pageFrame } from "@/features/nexus-showcase/components/parts";
import { release, stack } from "@/features/nexus-showcase/data/provenance";
import { showcaseModules } from "@/features/nexus-showcase/modules";
import { cn } from "@/lib/utils";

const flow = [
  { name: "Vue 控制台", detail: "/nexus/ · 承载令牌只在内存" },
  { name: "Spring MVC", detail: "/nexus/api/v1 · 角色与校验" },
  { name: "事务服务", detail: "锁 · 复核 · 流水 · 幂等" },
  { name: "MyBatis XML", detail: "#{…} 绑定 · PageHelper" },
  { name: "MySQL 8.4", detail: "InnoDB · CHECK 约束" },
];

/** The NEXUS project overview. `projectFacts` is the Registry record this page belongs to. */
export function NexusOverview({ projectFacts }: { projectFacts?: ReactNode }) {
  return (
    <>
    <div className={pageFrame}>
      <header className="grid gap-10 pb-16 pt-10 min-[1181px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] min-[1181px]:items-end min-[1181px]:pb-24 min-[1181px]:pt-16">
        <div className="min-w-0">
          <div className="enter flex flex-wrap items-center gap-2">
            <Kicker>项目 · 仓储智能调度</Kicker>
            <span className="font-code text-[.75rem] text-muted-foreground">{release.name}</span>
          </div>
          <h1 className="mt-6 text-[clamp(4rem,11vw,10rem)] font-medium leading-[.86] tracking-[-.065em]">
            <span className="title-line"><span>NEXUS</span></span>
          </h1>
          <p className="enter mt-8 max-w-[38rem] text-[clamp(1.125rem,1.6vw,1.45rem)] leading-[1.55] tracking-[-.01em]" style={delay(220)}>
            一个仓库，四种工程视角：浏览器里的作业工作台，事务型库存服务，用本机模型规划调拨的 Agent，以及读取同一份场景数据的原生 OpenGL 数字孪生。
          </p>
          <p className="enter mt-4 max-w-[38rem] text-[.875rem] leading-7 text-muted-foreground" style={delay(280)}>
            本页的每个数字、截图和渲染帧都来自冻结版本的真实运行，并注明出处；浏览器里重画的示意图会单独标出。
          </p>
        </div>
        <figure className="enter-media min-w-0" style={delay(200)}>
          <div className="overflow-hidden rounded-card bg-[#0f131a]">
            <Image unoptimized alt="原生 OpenGL 渲染的仓库：透明目标罩中的两只货箱、货架与地面阴影" className="block h-auto w-full" height={900} priority sizes="(min-width: 1181px) 52vw, 100vw" src="/showcase/nexus/native/target-baseline.webp" width={1600} />
          </div>
          <figcaption className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground">
            <EvidenceTag kind="recorded">原生渲染</EvidenceTag>
            Nexus.exe · OpenGL 3.3 Core · 1920 × 1080 · 透明目标视角
          </figcaption>
        </figure>
      </header>
    </div>
    {projectFacts ? <div className="mb-16">{projectFacts}</div> : null}
    <div className={pageFrame}>
      <section aria-labelledby="experiences">
        <h2 className="sr-only" id="experiences">四个技术体验</h2>
        <ol className="border-t border-foreground">
          {showcaseModules.map((module, index) => (
            <li className="border-b border-border/12" key={module.slug}>
              <Link className="group grid gap-6 py-10 min-[1024px]:grid-cols-[5rem_minmax(0,1fr)_minmax(0,26rem)] min-[1024px]:gap-10 min-[1024px]:py-14" href={module.href} prefetch={false}>
                <span className="font-code text-[.8125rem] text-muted-foreground">{module.index}</span>
                <span className="min-w-0">
                  <span className="block font-code text-[.75rem] text-muted-foreground">{module.english}</span>
                  <span className="mt-2 flex items-center gap-4 text-[clamp(2rem,4.4vw,3.9rem)] font-medium leading-[1.02] tracking-[-.045em]">
                    <span className="link-grow">{module.name}</span>
                    <LoopArrow className="text-[.6em] text-muted-foreground" />
                  </span>
                  <span className="mt-5 block max-w-[40rem] text-[.9375rem] leading-7 text-muted-foreground">{module.summary}</span>
                  <span className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="text-[1.75rem] font-medium leading-none tracking-[-.04em] tabular-nums">{module.figure[0]}</span>
                    <span className="text-[.8125rem] text-muted-foreground">{module.figure[1]}</span>
                  </span>
                </span>
                <span className={cn("block overflow-hidden rounded-card bg-surface-muted min-[1024px]:self-center", index === 3 && "bg-[#0f131a]")}>
                  <Image unoptimized alt={module.image.alt} className="block aspect-[16/10] h-auto w-full object-cover object-top transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.03]" height={module.image.height} sizes="(min-width: 1024px) 26rem, 100vw" src={module.image.src} width={module.image.width} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="one-system" className="mt-24 grid gap-10 min-[1181px]:grid-cols-[16rem_minmax(0,1fr)] min-[1181px]:gap-12">
        <div>
          <Kicker as="h2" id="one-system">同一个系统</Kicker>
          <p className="mt-4 text-[.875rem] leading-7 text-muted-foreground">四个体验不是四个项目。控制台与 Agent 调用同一组 HTTP 接口；服务端 A* 与原生渲染读取同一份场景 JSON；所有写入只经过事务服务。</p>
        </div>
        <div className="min-w-0">
          <ol className="grid gap-px overflow-hidden rounded-card bg-border/10 min-[821px]:grid-cols-5">
            {flow.map((node, index) => (
              <li className="bg-surface px-4 py-5" key={node.name}>
                <span className="font-code text-[.6875rem] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <span className="mt-6 block text-[1.0625rem] font-medium tracking-[-.015em]">{node.name}</span>
                <span className="mt-1 block text-[.75rem] leading-5 text-muted-foreground">{node.detail}</span>
              </li>
            ))}
          </ol>
          <div className="mt-px grid gap-px overflow-hidden rounded-card bg-border/10 min-[821px]:grid-cols-2">
            <p className="bg-surface px-4 py-4 text-[.8125rem] leading-6"><b className="font-medium">调度 Agent</b> 通过同一个 WAR 的 <span className="font-code text-[.75rem]">/nexus/api/v1/agent</span> 网关调用本机模型 worker；只读工具，只出计划。</p>
            <p className="bg-surface px-4 py-4 text-[.8125rem] leading-6"><b className="font-medium">原生渲染</b> 是独立的 Windows 程序，读取与服务端相同契约的 <span className="font-code text-[.75rem]">warehouse-demo.json</span>；它不在浏览器里运行。</p>
          </div>
          <dl className="mt-10 border-t border-border/12">
            {stack.map(([label, value]) => (
              <div className="spec-row" key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-right text-[.8125rem] font-medium">{value}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="evidence" className="mt-24 grid gap-10 min-[1181px]:grid-cols-[16rem_minmax(0,1fr)] min-[1181px]:gap-12">
        <div>
          <Kicker as="h2" id="evidence">怎么读这些证据</Kicker>
          <p className="mt-4 text-[.875rem] leading-7 text-muted-foreground">每个模块都把材料分成三类，并在旁边标出。</p>
        </div>
        <div className="min-w-0">
          <EvidenceLegend />
          <dl className="mt-6 grid gap-px overflow-hidden rounded-card bg-border/10 text-[.8125rem] min-[640px]:grid-cols-2 min-[1181px]:grid-cols-4">
            {[
              ["发布", `${release.name} · build ${release.build}`],
              ["接口契约", release.contract],
              ["控制台", release.console],
              ["证据提交", `${release.frozenPhase4}（Phase 4 冻结）· ${release.phase5bEvidence}（Phase 5-B）`],
            ].map(([label, value]) => (
              <div className="bg-surface px-4 py-3" key={label}><dt className="text-[.6875rem] text-muted-foreground">{label}</dt><dd className="mt-1 font-code text-[.75rem]">{value}</dd></div>
            ))}
          </dl>
        </div>
      </section>
      <div className="h-24" />
    </div>
    </>
  );
}
