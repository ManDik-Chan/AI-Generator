import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { LoopArrow, SectionHead, ToneBadge } from "@/components/platform/primitives";
import { draftStateMeta, roleLabels, visibilityMeta } from "@/features/platform/labels";
import type { RegistryProjectItem, RegistryProjects, RegistryUnavailable } from "@/features/platform/registry-source";

const unavailable: Record<RegistryUnavailable, { title: string; detail: string }> = {
  DISABLED: { title: "Project Registry 未在此部署开启", detail: "真实项目的读取接口关闭，这里不显示任何项目，也不会用示例代替。" },
  NOT_QUALIFIED: { title: "你的账户还没有 Registry 访问资格", detail: "真实项目只对获准的内部操作员开放。资格由数据库管理员单独授予，项目角色不会自动带来这项资格。" },
  SIGNED_OUT: { title: "登录状态已失效", detail: "重新登录后再读取你的项目。" },
  UNAVAILABLE: { title: "暂时读不到 Registry", detail: "读取失败，未显示任何项目。稍后刷新重试。" },
};

export function registryEditorHref(project: Pick<RegistryProjectItem, "id">) {
  return `/developer/registry/projects/${project.id}`;
}

/** Facts every Registry project page shows: where the data comes from and what state it is in. */
export function RegistryProjectFacts({ project }: { project: RegistryProjectItem }) {
  const facts: [string, string][] = [
    ["来源", "Project Registry · 持久化"],
    ["可见性", `${visibilityMeta[project.visibility].label} · ${project.visibility}`],
    ["你的角色", project.roles.map((role) => roleLabels[role]).join("、")],
    ["草稿", `${draftStateMeta[project.draft.state].label} · rev ${project.draft.revision}`],
    ["Manifest 版本", project.manifest?.version ?? "尚未写入"],
  ];
  return (
    <section aria-label="项目登记信息" className="rounded-card bg-surface">
      <dl className="grid gap-px overflow-hidden rounded-card bg-border/10 text-[.8125rem] min-[640px]:grid-cols-3 min-[1181px]:grid-cols-5">
        {facts.map(([label, value]) => <div className="bg-surface px-4 py-3" key={label}><dt className="text-[.6875rem] text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}
      </dl>
      <p className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[.75rem] text-muted-foreground">
        <span className="font-code">{project.slug} · {project.id}</span>
        <Link className="link-grow inline-flex items-center gap-1 font-medium text-foreground" href={registryEditorHref(project)} prefetch={false}>在 Registry 中管理<ArrowUpRight className="size-3.5" /></Link>
      </p>
    </section>
  );
}

/** The viewer's persisted projects at the top of the Projects dashboard. */
export function RegistryProjectsSection({ registry }: { registry: RegistryProjects }) {
  return (
    <section aria-labelledby="registry-projects" className="mb-20">
      <SectionHead id="registry-projects" meta={<ToneBadge dot tone={registry.status === "ok" ? "success" : "neutral"}>{registry.status === "ok" ? "Project Registry · 已保存" : "Project Registry"}</ToneBadge>}>我的项目</SectionHead>
      {registry.status !== "ok" ? (
        <div className="rounded-card bg-surface p-5" role="status">
          <p className="text-[1.0625rem] font-medium tracking-[-.015em]">{unavailable[registry.status].title}</p>
          <p className="mt-2 max-w-[44rem] text-[.8125rem] leading-6 text-muted-foreground">{unavailable[registry.status].detail}</p>
        </div>
      ) : registry.projects.length === 0 ? (
        <div className="rounded-card bg-surface p-5" role="status">
          <p className="text-[1.0625rem] font-medium tracking-[-.015em]">还没有项目</p>
          <p className="mt-2 max-w-[44rem] text-[.8125rem] leading-6 text-muted-foreground">在 Registry 中创建的项目会出现在这里。新项目默认私有，只有成员可见。</p>
          <Link className="link-grow mt-4 inline-flex items-center gap-1 text-[.8125rem] font-medium" href="/developer/registry" prefetch={false}>打开 Registry<ArrowUpRight className="size-3.5" /></Link>
        </div>
      ) : (
        <ul className="grid gap-0.5 min-[821px]:grid-cols-2">
          {registry.projects.map((project) => (
            <li key={project.id}>
              <Link className="group flex min-h-[11rem] flex-col rounded-card bg-surface p-5 transition-colors duration-500 hover:bg-surface-muted" href={`/projects/${project.slug}`} prefetch={false}>
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-code text-[.75rem] text-muted-foreground">{project.slug}</span>
                    <span className="mt-1 block text-[1.5rem] font-medium leading-tight tracking-[-.03em]"><span className="link-grow">{project.manifest?.name ?? project.slug}</span></span>
                  </span>
                  <LoopArrow className="mt-1 shrink-0 text-muted-foreground" dir="ur" />
                </span>
                <span className="mt-3 line-clamp-2 text-[.8125rem] leading-5 text-muted-foreground">{project.manifest?.summary ?? "草稿内容尚未写入。"}</span>
                <span className="mt-auto flex flex-wrap gap-1.5 pt-5">
                  <ToneBadge tone={visibilityMeta[project.visibility].tone}>{visibilityMeta[project.visibility].label}</ToneBadge>
                  <ToneBadge tone={draftStateMeta[project.draft.state].tone}>{draftStateMeta[project.draft.state].label} · rev {project.draft.revision}</ToneBadge>
                  {project.roles.map((role) => <ToneBadge key={role} tone="neutral">{roleLabels[role]}</ToneBadge>)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A Registry project without a bundled experience: its saved manifest and presentation outline. */
export function RegistryProjectOverview({ project }: { project: RegistryProjectItem }) {
  return (
    <div className="pb-6">
      <p className="font-code text-[.75rem] text-muted-foreground">项目 · {project.slug}</p>
      <h1 className="mt-3 text-[clamp(2.5rem,6vw,5rem)] font-medium leading-[.95] tracking-[-.05em]">{project.manifest?.name ?? project.slug}</h1>
      <p className="mt-5 max-w-[44rem] text-[1rem] leading-7 text-muted-foreground">{project.manifest?.summary ?? "草稿内容尚未写入。在 Registry 中写入第一版内容后，名称、简介与章节会显示在这里。"}</p>
      <div className="mt-10"><RegistryProjectFacts project={project} /></div>
      {project.sections.length ? (
        <section aria-labelledby="registry-sections" className="mt-14">
          <SectionHead id="registry-sections">展示章节</SectionHead>
          <ol className="border-t border-foreground">
            {project.sections.map((section, index) => (
              <li className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-3 border-b border-border/12 py-3 text-[.875rem]" key={section.id}>
                <span className="font-code text-[.75rem] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <span>{section.title}</span>
                <span className="font-code text-[.6875rem] text-muted-foreground">{section.kind}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
