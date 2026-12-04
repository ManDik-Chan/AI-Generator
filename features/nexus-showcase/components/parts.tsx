import "server-only";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Kicker, LoopArrow, delay } from "@/components/platform/primitives";
import { evidenceKinds, type EvidenceKind } from "@/features/nexus-showcase/data/provenance";
import { moduleBySlug, SHOWCASE_BASE, type ShowcaseModule } from "@/features/nexus-showcase/modules";
import { cn } from "@/lib/utils";

/* Server-rendered building blocks of the showcase. */

export const pageFrame = "mx-auto max-w-[100rem] px-4 min-[521px]:px-6 min-[1024px]:px-[clamp(1.5rem,3vw,3rem)]";

const kindClasses: Record<EvidenceKind, string> = {
  live: "bg-success-subtle text-success-foreground",
  recorded: "bg-foreground text-background",
  illustration: "demo-outline text-muted-foreground",
};

/** Marks what a block is: a live request, a recorded artifact, or a browser illustration. */
export function EvidenceTag({ kind, className, children }: { kind: EvidenceKind; className?: string; children?: ReactNode }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[.6875rem] font-medium leading-5", kindClasses[kind], className)} title={evidenceKinds[kind].detail}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full bg-current", kind === "illustration" && "opacity-60")} />
      {evidenceKinds[kind].label}
      {children ? <span className="font-normal opacity-80">· {children}</span> : null}
    </span>
  );
}

/** One legend explaining the three evidence kinds, shown once per page. */
export function EvidenceLegend({ className }: { className?: string }) {
  return (
    <dl className={cn("grid gap-px overflow-hidden rounded-card bg-border/10 min-[821px]:grid-cols-3", className)}>
      {(Object.keys(evidenceKinds) as EvidenceKind[]).map((kind) => (
        <div className="bg-surface px-4 py-3" key={kind}>
          <dt><EvidenceTag kind={kind} /></dt>
          <dd className="mt-2 text-[.75rem] leading-5 text-muted-foreground">{evidenceKinds[kind].detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A large image with a caption that always names its kind and source. */
export function ShowcaseFigure({
  src, alt, width, height, kind, caption, source, className, priority = false, frameClassName,
}: {
  src: string; alt: string; width: number; height: number; kind: EvidenceKind; caption: ReactNode; source?: ReactNode;
  className?: string; priority?: boolean; frameClassName?: string;
}) {
  return (
    <figure className={cn("min-w-0", className)}>
      <div className={cn("overflow-hidden rounded-card bg-surface-muted", frameClassName)}>
        <Image unoptimized alt={alt} className="block h-auto w-full" height={height} priority={priority} sizes="(min-width: 1024px) 70vw, 100vw" src={src} width={width} />
      </div>
      <figcaption className="mt-3 flex flex-col gap-1.5 text-[.8125rem] leading-5 min-[640px]:flex-row min-[640px]:items-start min-[640px]:gap-3">
        <EvidenceTag className="mt-px" kind={kind} />
        <span className="min-w-0">
          <span>{caption}</span>
          {source ? <span className="mt-0.5 block font-code text-[.6875rem] text-muted-foreground">{source}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}

/** Editorial header of one experience: index, two-line title, one paragraph and its outcome. */
export function ModuleHeader({ module, children, meta }: { module: ShowcaseModule; children?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="pb-10 pt-10 min-[1024px]:pb-14 min-[1024px]:pt-16">
      <div className="enter flex flex-wrap items-center gap-2">
        <Kicker>NEXUS · {module.index}</Kicker>
        <span className="font-code text-[.75rem] text-muted-foreground">{module.english}</span>
        {meta}
      </div>
      <div className="mt-6 grid gap-10 min-[1181px]:grid-cols-[minmax(0,1fr)_22rem] min-[1181px]:items-end">
        <div className="min-w-0">
          <h1 className="text-balance text-[clamp(2.6rem,6.4vw,6rem)] font-medium leading-[.98] tracking-[-.05em]">
            <span className="title-line"><span>{module.name}</span></span>
          </h1>
          <p className="enter mt-6 max-w-[44rem] text-[clamp(1rem,1.25vw,1.1875rem)] leading-8 text-muted-foreground" style={delay(220)}>{module.summary}</p>
        </div>
        <div className="enter border-t border-foreground pt-4" style={delay(320)}>
          <p className="text-[clamp(2.6rem,4.4vw,4rem)] font-medium leading-none tracking-[-.05em] tabular-nums">{module.figure[0]}</p>
          <p className="mt-2 text-[.8125rem] text-muted-foreground">{module.figure[1]}</p>
          <p className="mt-4 text-[.8125rem] leading-5">{module.outcome}</p>
        </div>
      </div>
      {children ? <div className="enter mt-10" style={delay(380)}>{children}</div> : null}
    </header>
  );
}

/** A numbered chapter inside an experience. */
export function Chapter({ id, index, title, lead, aside, children, className }: { id: string; index: string; title: string; lead?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("border-t border-border/12 pt-8 min-[1024px]:pt-10", className)}>
      <div className="grid gap-6 min-[1181px]:grid-cols-[16rem_minmax(0,1fr)] min-[1181px]:gap-12">
        <div className="min-w-0">
          <p className="font-code text-[.75rem] text-muted-foreground">{index}</p>
          <h2 className="mt-2 text-[clamp(1.5rem,2.2vw,2rem)] font-medium leading-[1.12] tracking-[-.035em]" id={id}>{title}</h2>
          {aside ? <div className="mt-4">{aside}</div> : null}
        </div>
        <div className="min-w-0">
          {lead ? <p className="mb-8 max-w-[46rem] text-[.9375rem] leading-7 text-muted-foreground">{lead}</p> : null}
          {children}
        </div>
      </div>
    </section>
  );
}

/** Previous / next experience, so each module ends with a way onward. */
export function ModulePager({ slug }: { slug: ShowcaseModule["slug"] }) {
  const { previous, next } = moduleBySlug(slug);
  const links = [
    previous ? { href: previous.href, label: "上一个", title: `${previous.index} ${previous.name}` } : { href: SHOWCASE_BASE, label: "回到", title: "NEXUS 总览" },
    next ? { href: next.href, label: "下一个", title: `${next.index} ${next.name}` } : { href: SHOWCASE_BASE, label: "回到", title: "NEXUS 总览" },
  ];
  return (
    <nav aria-label="继续浏览" className="mt-24 grid gap-0.5 min-[821px]:grid-cols-2">
      {links.map((link, index) => (
        <Link className={cn("group flex min-h-[9rem] flex-col justify-between rounded-card bg-surface p-6 transition-colors duration-500 hover:bg-surface-muted", index === 1 && "min-[821px]:items-end min-[821px]:text-right")} href={link.href} key={link.label + link.href} prefetch={false}>
          <span className="text-[.75rem] text-muted-foreground">{link.label}</span>
          <span className="flex items-center gap-3 text-[clamp(1.25rem,2vw,1.75rem)] font-medium tracking-[-.03em]"><span className="link-grow">{link.title}</span><LoopArrow className="text-muted-foreground" /></span>
        </Link>
      ))}
    </nav>
  );
}

/** Monospace source reference into the NEXUS repository. */
export function SourceRef({ children }: { children: ReactNode }) {
  return <code className="font-code text-[.75rem] text-muted-foreground">{children}</code>;
}
