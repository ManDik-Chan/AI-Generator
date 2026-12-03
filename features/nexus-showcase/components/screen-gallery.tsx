"use client";

import Image from "next/image";
import { useState } from "react";

import { Segment, SegmentedControl } from "@/components/ui/segmented-control";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";

export interface Screen {
  id: string;
  label: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  points: string[];
  source: string;
}

/** Recorded console screens, one at a time, with what each one demonstrates. */
export function ScreenGallery({ screens, label }: { screens: Screen[]; label: string }) {
  const [active, setActive] = useState(screens[0].id);
  const screen = screens.find((item) => item.id === active) ?? screens[0];
  return (
    <div>
      <div className="premium-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
        <SegmentedControl label={label}>
          {screens.map((item) => (
            <Segment active={item.id === screen.id} aria-controls={`screen-${item.id}`} id={`tab-${item.id}`} key={item.id} onClick={() => setActive(item.id)}>{item.label}</Segment>
          ))}
        </SegmentedControl>
      </div>
      <div aria-labelledby={`tab-${screen.id}`} className="mt-5 grid gap-6 min-[1181px]:grid-cols-[minmax(0,1fr)_19rem]" id={`screen-${screen.id}`} role="tabpanel">
        <div className="max-h-[46rem] overflow-y-auto rounded-card bg-surface-muted premium-scrollbar">
          <Image unoptimized alt={screen.alt} className="block h-auto w-full" height={screen.height} key={screen.src} sizes="(min-width: 1181px) 70vw, 100vw" src={screen.src} width={screen.width} />
        </div>
        <div className="min-w-0">
          <EvidenceTag kind="recorded" />
          <p className="mt-3 text-[1.0625rem] font-medium leading-7 tracking-[-.015em]">{screen.caption}</p>
          <ul className="mt-4 space-y-2.5 text-[.8125rem] leading-5">
            {screen.points.map((point) => <li className="flex gap-2.5" key={point}><span aria-hidden="true" className="mt-[.45rem] size-1.5 shrink-0 rounded-full bg-primary" />{point}</li>)}
          </ul>
          <p className="mt-5 font-code text-[.6875rem] leading-5 text-muted-foreground">{screen.source}</p>
        </div>
      </div>
    </div>
  );
}
