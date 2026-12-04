"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Segment, SegmentedControl } from "@/components/ui/segmented-control";

interface Sequence {
  id: string;
  label: string;
  frames: { src: string; alt: string; time: string; caption: ReactNode }[];
}

export function ImageSequence({ sequences, selectionLabel, sliderLabel }: {
  sequences: Sequence[];
  selectionLabel: string;
  sliderLabel: string;
}) {
  const [sequenceIndex, setSequenceIndex] = useState(0);
  const { frames } = sequences[sequenceIndex];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % frames.length), 750);
    return () => window.clearInterval(timer);
  }, [playing, frames.length]);

  const frame = frames[index];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl label={selectionLabel}>
          {sequences.map(({ id, label }, position) => (
            <Segment active={sequenceIndex === position} key={id} onClick={() => { setSequenceIndex(position); setIndex((value) => Math.min(value, sequences[position].frames.length - 1)); }}>{label}</Segment>
          ))}
        </SegmentedControl>
        <Button onClick={() => setPlaying((value) => !value)} size="sm" variant="outline">{playing ? <><Pause className="size-3.5" />暂停</> : <><Play className="size-3.5" />逐帧播放</>}</Button>
      </div>
      <div className="mt-5 overflow-hidden rounded-card bg-[#0f131a]">
        <Image unoptimized alt={frame.alt} className="block h-auto w-full" height={720} key={frame.src} sizes="(min-width: 1181px) 72vw, 100vw" src={frame.src} width={1280} />
      </div>
      <label className="mt-4 flex items-center gap-4 text-[.75rem] text-muted-foreground">
        <span className="shrink-0 font-code">{frame.time}</span>
        <input aria-label={sliderLabel} className="w-full accent-[hsl(var(--foreground))]" max={frames.length - 1} min={0} onChange={(event) => { setPlaying(false); setIndex(Number(event.target.value)); }} step={1} type="range" value={index} />
        <span className="shrink-0 font-code">{index + 1} / {frames.length}</span>
      </label>
      {frame.caption}
    </div>
  );
}
