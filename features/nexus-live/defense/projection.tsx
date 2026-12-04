"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";

export function CameraProjection() {
  const [degrees, setDegrees] = useState(44);
  const id = useId();
  const radians = degrees * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const vertices = [
    [-1.2, 0, -0.8], [1.2, 0, -0.8], [1.2, 0, 0.8], [-1.2, 0, 0.8],
    [-1.2, 0.9, -0.8], [1.2, 0.9, -0.8], [1.2, 0.9, 0.8], [-1.2, 0.9, 0.8],
  ];
  const projection = vertices.map(([x, y, z]) => {
    const right = x * cosine - z * sine;
    const depth = x * sine + z * cosine;
    const perspective = 320 / (5 + depth * 0.89 - y * 0.45);
    return [200 + right * perspective, 136 - (y * 0.89 + depth * 0.45) * perspective];
  });
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  return (
    <figure className="space-y-4 rounded-card border border-border/20 bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">观察角、深度和投影</h3>
        <Button onClick={() => setDegrees(44)} size="sm" type="button" variant="outline">重置观察角</Button>
      </div>
      <div className="grid items-center gap-4 md:grid-cols-[1.2fr_1fr]">
        <svg aria-label="实时重算的货架线框透视投影" className="h-52 w-full rounded-card bg-background" role="img" viewBox="0 0 400 205">
          <path className="text-muted-foreground/35" d="M 0 136 H 400 M 200 0 V 205" stroke="currentColor" strokeDasharray="4 7" />
          {edges.map(([a, b]) => <line className="text-emerald-600 dark:text-emerald-400" key={a + "-" + b} stroke="currentColor" strokeWidth="2.5" x1={projection[a][0]} x2={projection[b][0]} y1={projection[a][1]} y2={projection[b][1]} />)}
          {projection.map(([x, y], index) => <circle className="fill-amber-500" cx={x} cy={y} key={index} r="3.2" />)}
        </svg>
        <div>
          <label className="block text-sm" htmlFor={id}>绕垂直轴观察角</label>
          <input className="mt-2 w-full accent-emerald-600" id={id} max={180} min={-180} onChange={event => setDegrees(Number(event.target.value))} type="range" value={degrees} />
          <output className="font-code text-sm">{degrees}°</output>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">拖动时重算货架八个角点的观察坐标并按深度缩放。与真实渲染相同，远侧边长在投影中缩短。</p>
        </div>
      </div>
    </figure>
  );
}
