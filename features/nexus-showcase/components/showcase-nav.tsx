"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SHOWCASE_BASE, showcaseModules } from "@/features/nexus-showcase/modules";
import { cn } from "@/lib/utils";

const items = [{ href: SHOWCASE_BASE, index: "00", label: "总览" }, ...showcaseModules.map((module) => ({ href: module.href, index: module.index, label: module.name }))];

/** The NEXUS sub-navigation, shared by the landing page and all four experiences. */
export function ShowcaseNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="NEXUS 技术展示" className="sticky top-[4.5rem] z-30 border-b border-border/10 bg-background/92 backdrop-blur-xl">
      <div className="premium-scrollbar mx-auto flex max-w-[100rem] items-center gap-1 overflow-x-auto px-4 py-2 min-[521px]:px-6 min-[1024px]:px-[clamp(1.5rem,3vw,3rem)]">
        <Link className="mr-3 shrink-0 font-code text-[.75rem] font-semibold tracking-[.08em]" href={SHOWCASE_BASE} prefetch={false}>NEXUS</Link>
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[.8125rem] font-medium transition-colors duration-500",
                active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-surface hover:text-foreground",
              )}
              href={item.href}
              key={item.href}
              prefetch={false}
            >
              <span className={cn("font-code text-[.6875rem]", active ? "text-background/70" : "text-muted-foreground/70")}>{item.index}</span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
