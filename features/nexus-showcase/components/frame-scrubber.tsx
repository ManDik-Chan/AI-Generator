"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Segment, SegmentedControl } from "@/components/ui/segmented-control";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";
import type { sequenceHashes as hashes, sequenceTimes as times } from "@/features/nexus-showcase/data/graphics";

type SequenceCamera = "hierarchy" | "overview";

/**
 * Eight native frames at fixed simulation times. Playing steps through recorded frames;
 * it is a flip-book of captures, not a video and not a browser re-render.
 */
export function FrameScrubber({ sequenceHashes, sequenceTimes }: { sequenceHashes: typeof hashes; sequenceTimes: typeof times }) {
  const [camera, setCamera] = useState<SequenceCamera>("hierarchy");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % sequenceTimes.length), 750);
    return () => window.clearInterval(timer);
  }, [playing, sequenceTimes.length]);

  const time = sequenceTimes[index];
  const file = (t: string) => `/showcase/nexus/native/seq-${camera}-${t.replace(".", "")}.webp`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl label="相机">
          <Segment active={camera === "hierarchy"} onClick={() => setCamera("hierarchy")}>跟随 AGV</Segment>
          <Segment active={camera === "overview"} onClick={() => setCamera("overview")}>仓库全景</Segment>
        </SegmentedControl>
        <Button onClick={() => setPlaying((value) => !value)} size="sm" variant="outline">{playing ? <><Pause className="size-3.5" />暂停</> : <><Play className="size-3.5" />逐帧播放</>}</Button>
      </div>
      <div className="mt-5 overflow-hidden rounded-card bg-[#0f131a]">
        <Image unoptimized alt={`原生渲染帧，${camera === "hierarchy" ? "跟随视角" : "全景视角"}，t = ${time} 秒`} className="block h-auto w-full" height={720} key={file(time)} sizes="(min-width: 1181px) 72vw, 100vw" src={file(time)} width={1280} />
      </div>
      <label className="mt-4 flex items-center gap-4 text-[.75rem] text-muted-foreground">
        <span className="shrink-0 font-code">t = {time} s</span>
        <input aria-label="仿真时间" className="w-full accent-[hsl(var(--foreground))]" max={sequenceTimes.length - 1} min={0} onChange={(event) => { setPlaying(false); setIndex(Number(event.target.value)); }} step={1} type="range" value={index} />
        <span className="shrink-0 font-code">{index + 1} / {sequenceTimes.length}</span>
      </label>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground">
        <EvidenceTag kind="recorded">原生帧序列</EvidenceTag>
        <span className="font-code">Nexus.exe --verify --camera {camera} --size 1280x720 --time {time}</span>
        <span>帧哈希 <span className="font-code">{sequenceHashes[camera][index]}</span></span>
      </p>
    </div>
  );
}
