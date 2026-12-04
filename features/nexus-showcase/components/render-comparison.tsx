import "server-only";

import { ImageComparison } from "@/components/showcase/image-comparison";
import { comparisons, frameRow, nativeRun } from "@/features/nexus-showcase/data/graphics";
import { EvidenceTag } from "./parts";

const format = new Intl.NumberFormat("zh-CN");
const examples = comparisons.map((comparison) => {
  const base = frameRow(comparison.camera, "baseline");
  const variant = frameRow(comparison.camera, comparison.id);
  return {
    id: comparison.id,
    key: comparison.key,
    title: comparison.title,
    baseline: {
      src: `/showcase/nexus/native/${comparison.camera}-baseline.webp`,
      alt: `原生渲染，${comparison.camera} 视角，基线`,
    },
    variant: `/showcase/nexus/native/${comparison.camera}-${comparison.id}.webp`,
    caption: (
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded">Nexus.exe --verify</EvidenceTag>{nativeRun.size} · 相机 {comparison.camera} · t = {base?.timeSeconds.toFixed(2)} s · 两帧仅改变一个变量</p>
    ),
    description: (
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
    ),
  };
});

export function RenderComparison() {
  return <ImageComparison comparisons={examples} />;
}
