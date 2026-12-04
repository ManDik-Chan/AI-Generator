import "server-only";

import { ImageSequence } from "@/components/showcase/image-sequence";
import { sequenceHashes, sequenceTimes } from "@/features/nexus-showcase/data/graphics";
import { EvidenceTag } from "./parts";

const cameras = [
  { camera: "hierarchy", label: "跟随 AGV", view: "跟随视角" },
  { camera: "overview", label: "仓库全景", view: "全景视角" },
] as const;

const sequences = cameras.map(({ camera, label, view }) => ({
  id: camera,
  label,
  frames: sequenceTimes.map((time, index) => ({
    src: `/showcase/nexus/native/seq-${camera}-${time.replace(".", "")}.webp`,
    alt: `原生渲染帧，${view}，t = ${time} 秒`,
    time: `t = ${time} s`,
    caption: (
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground">
        <EvidenceTag kind="recorded">原生帧序列</EvidenceTag>
        <span className="font-code">Nexus.exe --verify --camera {camera} --size 1280x720 --time {time}</span>
        <span>帧哈希 <span className="font-code">{sequenceHashes[camera][index]}</span></span>
      </p>
    ),
  })),
}));

export function FrameScrubber() {
  return <ImageSequence sequences={sequences} selectionLabel="相机" sliderLabel="仿真时间" />;
}
