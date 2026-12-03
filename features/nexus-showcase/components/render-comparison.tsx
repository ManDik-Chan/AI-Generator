"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { Segment, SegmentedControl } from "@/components/ui/segmented-control";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";
import type { comparisons as comparisonData, frameRows as frameData, nativeRun as runData } from "@/features/nexus-showcase/data/graphics";

const format = new Intl.NumberFormat("zh-CN");

/**
 * Two native captures of the same camera, time and size that differ in one variable.
 * The divider only reveals one recorded frame over the other; nothing is re-rendered here.
 */
export function RenderComparison({ comparisons, frameRows, nativeRun }: { comparisons: typeof comparisonData; frameRows: typeof frameData; nativeRun: typeof runData }) {
  const [id, setId] = useState(comparisons[0].id);
  const [split, setSplit] = useState(50);
  const overlay = useRef<HTMLDivElement>(null);
  const comparison = comparisons.find((item) => item.id === id) ?? comparisons[0];
  const base = frameRows.find((row) => row.camera === comparison.camera && row.experiment === "baseline");
  const variant = frameRows.find((row) => row.camera === comparison.camera && row.experiment === comparison.id);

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
            <Image unoptimized alt={`原生渲染，${comparison.camera} 视角，基线`} className="block h-auto w-full" height={900} sizes="(min-width: 1181px) 72vw, 100vw" src={`/showcase/nexus/native/${comparison.camera}-baseline.webp`} width={1600} />
            <div aria-hidden="true" className="absolute inset-0" ref={overlay}>
              <Image unoptimized alt="" className="block h-auto w-full" height={900} sizes="(min-width: 1181px) 72vw, 100vw" src={`/showcase/nexus/native/${comparison.camera}-${comparison.id}.webp`} width={1600} />
            </div>
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[hsl(var(--paper)/.92)] px-2.5 py-1 text-[.6875rem] font-medium text-[hsl(var(--ink))]">基线</span>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[hsl(var(--paper)/.92)] px-2.5 py-1 font-code text-[.6875rem] font-medium text-[hsl(var(--ink))]">{comparison.id}</span>
          </div>
          <label className="mt-4 flex items-center gap-4 text-[.75rem] text-muted-foreground">
            <span className="shrink-0">基线</span>
            <input aria-label="对照分界位置" className="w-full accent-[hsl(var(--foreground))]" max={100} min={0} onChange={(event) => setSplit(Number(event.target.value))} type="range" value={split} />
            <span className="shrink-0 font-code">{comparison.id}</span>
          </label>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded">Nexus.exe --verify</EvidenceTag>{nativeRun.size} · 相机 {comparison.camera} · t = {base?.timeSeconds.toFixed(2)} s · 两帧仅改变一个变量</p>
        </div>

        <div className="min-w-0">
          <p className="font-code text-[.75rem] text-muted-foreground">{comparison.key} · {comparison.variable}</p>
          <p className="mt-2 text-[1.375rem] font-medium leading-tight tracking-[-.025em]">{comparison.title}</p>
          <p className="mt-3 text-[.8125rem] leading-6">{comparison.explanation}</p>
          {variant && base ? (
            <dl className="mt-6 border-t border-foreground">
              <div className="spec-row"><dt className="text-xs text-muted-foreground">改变的像素</dt><dd className="text-right text-[.8125rem] font-medium tabular-nums">{format.format(variant.changedPixels)}</dd></div>
              <div className="spec-row"><dt className="text-xs text-muted-foreground">占整帧</dt><dd className="text-right text-[.8125rem] font-medium tabular-nums">{((variant.changedPixels / nativeRun.totalPixels) * 100).toFixed(2)}%</dd></div>
              <div className="spec-row"><dt className="text-xs text-muted-foreground">RGB 绝对差之和</dt><dd className="text-right text-[.8125rem] font-medium tabular-nums">{format.format(variant.rgbAbsoluteSum)}</dd></div>
              <div className="spec-row"><dt className="text-xs text-muted-foreground">基线帧哈希</dt><dd className="text-right font-code text-[.75rem]">{base.frameHash}</dd></div>
              <div className="spec-row"><dt className="text-xs text-muted-foreground">对照帧哈希</dt><dd className="text-right font-code text-[.75rem]">{variant.frameHash}</dd></div>
            </dl>
          ) : null}
          <p className="mt-4 text-[.6875rem] leading-5 text-muted-foreground">分母 {format.format(nativeRun.totalPixels)} 像素；任一通道有差即计为改变。帧哈希与显卡驱动有关，本页数据来自 {nativeRun.gpu}。</p>
        </div>
      </div>
    </div>
  );
}
