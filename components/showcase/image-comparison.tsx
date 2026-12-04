"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Segment, SegmentedControl } from "@/components/ui/segmented-control";

interface Comparison {
  id: string;
  key: string;
  title: string;
  baseline: { src: string; alt: string };
  variant: string;
  caption: ReactNode;
  description: ReactNode;
}

export function ImageComparison({ comparisons }: { comparisons: Comparison[] }) {
  const [id, setId] = useState(comparisons[0].id);
  const [split, setSplit] = useState(50);
  const overlay = useRef<HTMLDivElement>(null);
  const comparison = comparisons.find((item) => item.id === id) ?? comparisons[0];

  // Set through the CSSOM so no inline style attribute is rendered (AIG's CSP measures style-src-attr).
  useEffect(() => { if (overlay.current) overlay.current.style.clipPath = `inset(0 0 0 ${split}%)`; }, [split, id]);

  return (
    <div>
      <div className="premium-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
        <SegmentedControl label="对照实验">
          {comparisons.map((item) => (
            <Segment active={item.id === comparison.id} key={item.id} onClick={() => setId(item.id)}><span className="mr-1.5 font-code text-[.6875rem] opacity-60">{item.key}</span>{item.title}</Segment>
          ))}
        </SegmentedControl>
      </div>

      <div className="mt-5 grid gap-6 min-[1181px]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-card bg-[#0f131a]">
            <Image unoptimized alt={comparison.baseline.alt} className="block h-auto w-full" height={900} sizes="(min-width: 1181px) 72vw, 100vw" src={comparison.baseline.src} width={1600} />
            <div aria-hidden="true" className="absolute inset-0" ref={overlay}>
              <Image unoptimized alt="" className="block h-auto w-full" height={900} sizes="(min-width: 1181px) 72vw, 100vw" src={comparison.variant} width={1600} />
            </div>
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[hsl(var(--paper)/.92)] px-2.5 py-1 text-[.6875rem] font-medium text-[hsl(var(--ink))]">基线</span>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[hsl(var(--paper)/.92)] px-2.5 py-1 font-code text-[.6875rem] font-medium text-[hsl(var(--ink))]">{comparison.id}</span>
          </div>
          <label className="mt-4 flex items-center gap-4 text-[.75rem] text-muted-foreground">
            <span className="shrink-0">基线</span>
            <input aria-label="对照分界位置" className="w-full accent-[hsl(var(--foreground))]" max={100} min={0} onChange={(event) => setSplit(Number(event.target.value))} type="range" value={split} />
            <span className="shrink-0 font-code">{comparison.id}</span>
          </label>
          {comparison.caption}
        </div>

        {comparison.description}
      </div>
    </div>
  );
}
