"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { boxCorners, fitCamera, project } from "./scene-projection";

type Cell = [number, number];
type Scene = {
  grid: { width: number; height: number };
  blocked: Cell[];
  locations: { id: string; accessCell: Cell }[];
  robots: { id: string; cell: Cell }[];
  task?: { path: Cell[] };
};

const width = 800;
const height = 420;
const rackFaces = [
  { vertices: [0, 1, 5, 4], color: "#51647a" },
  { vertices: [1, 2, 6, 5], color: "#698097" },
  { vertices: [2, 3, 7, 6], color: "#60748b" },
  { vertices: [3, 0, 4, 7], color: "#6b8096" },
  { vertices: [4, 5, 6, 7], color: "#9aacc0" },
];

function paint(canvas: HTMLCanvasElement, scene: Scene, yaw: number, zoom: number, selection: string, showRoute: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: columns, height: rows } = scene.grid;
  const viewport = { width, height, columns, rows };
  const camera = fitCamera(viewport, yaw);
  camera.zoom *= zoom / 100;
  const point = (x: number, y: number, z = 0) => project({ x, y, z }, camera, viewport);
  const center = ([x, y]: Cell) => point(x + 0.5, y + 0.5);
  const path = (points: { x: number; y: number }[]) => {
    ctx.beginPath();
    points.forEach(({ x, y }, i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  };
  ctx.fillStyle = "#111e2b";
  ctx.fillRect(0, 0, width, height);
  path([point(0, 0), point(columns, 0), point(columns, rows), point(0, rows)]);
  ctx.fillStyle = "#233444";
  ctx.fill();
  ctx.strokeStyle = "#425768";
  ctx.lineWidth = 1;
  for (let col = 0; col <= columns; col++) {
    path([point(col, 0), point(col, rows)]);
    ctx.stroke();
  }
  for (let row = 0; row <= rows; row++) {
    path([point(0, row), point(columns, row)]);
    ctx.stroke();
  }
  if (showRoute && scene.task?.path.length) {
    path(scene.task.path.map(center));
    ctx.strokeStyle = "#69e7ad";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const faces = scene.blocked.flatMap(([x, y]) => {
    const corners = boxCorners(x + 0.5, y + 0.5, 0.85, 0.85, 1.2)
      .map(vertex => project(vertex, camera, viewport));
    return rackFaces.map(({ vertices, color }) => {
      const points = vertices.map(index => corners[index]);
      return { points, color, depth: points.reduce((total, vertex) => total + vertex.depth, 0) / points.length };
    });
  }).sort((left, right) => left.depth - right.depth);
  for (const face of faces) {
    path(face.points);
    ctx.fillStyle = face.color;
    ctx.fill();
  }
  ctx.font = "13px sans-serif";
  for (const { id, accessCell } of scene.locations) {
    const { x, y } = center(accessCell);
    ctx.fillStyle = selection === id ? "#ffe58c" : "#b9d1ec";
    ctx.beginPath();
    ctx.arc(x, y, selection === id ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(id, x + 9, y - 5);
  }
  for (const { cell } of scene.robots) {
    const { x, y } = center(cell);
    ctx.fillStyle = "#ffb46d";
    ctx.fillRect(x - 5, y - 5, 10, 10);
  }
}

export function CapturedScene({ source }: { source: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<Scene>();
  const [status, setStatus] = useState("idle");
  const [yaw, setYaw] = useState(18);
  const [zoom, setZoom] = useState(100);
  const [selection, setSelection] = useState("");
  const [showRoute, setShowRoute] = useState(true);
  const id = useId();

  async function load() {
    setStatus("loading");
    try {
      const response = await fetch(source, { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("Scene unavailable");
      setScene(await response.json() as Scene);
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }

  useEffect(() => {
    if (scene && canvas.current) paint(canvas.current, scene, yaw, zoom, selection, showRoute);
  }, [scene, yaw, zoom, selection, showRoute]);

  const location = scene?.locations.find(({ id }) => id === selection);
  return (
    <section aria-label="仓库 Canvas 场景" className="space-y-4 rounded-card border border-border/20 bg-surface p-4">
      {scene ? <>
        <p>已保存场景 · {scene.grid.width} × {scene.grid.height} 格</p>
        <canvas aria-label="仓库三维投影与已记录路线" className="h-auto w-full rounded-card" height={height} ref={canvas} width={width} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1" htmlFor={id + "-angle"}>
            旋转视角 {yaw}°
            <input id={id + "-angle"} max={180} min={-180} onChange={event => setYaw(Number(event.target.value))} type="range" value={yaw} />
          </label>
          <label className="grid gap-1" htmlFor={id + "-zoom"}>
            缩放 {zoom}%
            <input id={id + "-zoom"} max={160} min={65} onChange={event => setZoom(Number(event.target.value))} type="range" value={zoom} />
          </label>
          <label className="grid gap-1" htmlFor={id + "-location"}>
            查看库位
            <select className="rounded-control border border-border/30 bg-background p-2" id={id + "-location"} onChange={event => setSelection(event.target.value)} value={selection}>
              <option value="">选择库位</option>
              {scene.locations.map(({ id }) => <option key={id}>{id}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input checked={showRoute} onChange={event => setShowRoute(event.target.checked)} type="checkbox" />显示已记录路线
          </label>
        </div>
        {location ? <output aria-live="polite" className="block">库位 {location.id}，入口格点 [{location.accessCell.join(", ")}]</output> : null}
        <Button asChild size="sm" variant="outline"><a download href={source}>下载已保存场景</a></Button>
      </> : <>
        <Button disabled={status === "loading"} onClick={() => { void load(); }} type="button" variant="outline">
          {status === "loading" ? "正在加载场景…" : "加载仓库 Canvas 场景"}
        </Button>
        {status === "failed" ? <p role="alert">场景加载失败。请确认登录仍有效后重试。</p> : null}
      </>}
    </section>
  );
}
