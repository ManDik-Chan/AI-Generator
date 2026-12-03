import type { scene as warehouseScene, Cell } from "@/features/nexus-showcase/data/scene";
import { cn } from "@/lib/utils";

const CELL = 28;

/**
 * Browser illustration of the warehouse-demo floor with a recorded path. It redraws data,
 * it is not the native renderer. `progress` is the number of path moves to show (all when omitted).
 */
export function RouteGrid({ scene, path, progress, highlight = [], className, title }: { scene: typeof warehouseScene; path?: readonly (readonly number[])[]; progress?: number; highlight?: string[]; className?: string; title: string }) {
  const width = scene.width * CELL;
  const height = scene.height * CELL;
  const center = (cell: readonly number[]) => [cell[0] * CELL + CELL / 2, cell[1] * CELL + CELL / 2] as const;
  const shown = path ? path.slice(0, progress === undefined ? path.length : Math.max(1, progress + 1)) : [];
  const head = shown.length ? shown[shown.length - 1] : null;
  return (
    <svg aria-label={title} className={cn("block h-auto w-full", className)} role="img" viewBox={`0 0 ${width} ${height}`}>
      <title>{title}</title>
      <defs>
        <pattern height="6" id="nexus-hatch" patternTransform="rotate(45)" patternUnits="userSpaceOnUse" width="6">
          <line stroke="hsl(var(--foreground) / .45)" strokeWidth="1.5" x1="0" x2="0" y1="0" y2="6" />
        </pattern>
      </defs>
      <rect fill="hsl(var(--surface-raised))" height={height} width={width} />
      {Array.from({ length: scene.width + 1 }, (_, x) => <line key={`x${x}`} stroke="hsl(var(--border) / .1)" x1={x * CELL} x2={x * CELL} y1={0} y2={height} />)}
      {Array.from({ length: scene.height + 1 }, (_, y) => <line key={`y${y}`} stroke="hsl(var(--border) / .1)" x1={0} x2={width} y1={y * CELL} y2={y * CELL} />)}
      {scene.blocked.map((cell: Cell) => <rect fill="url(#nexus-hatch)" height={CELL - 2} key={cell.join()} stroke="hsl(var(--foreground) / .35)" width={CELL - 2} x={cell[0] * CELL + 1} y={cell[1] * CELL + 1} />)}
      {scene.locations.map((location) => {
        const strong = highlight.includes(location.id);
        return (
          <g key={location.id}>
            <rect fill={strong ? "hsl(var(--primary) / .16)" : "none"} height={CELL - 4} stroke={strong ? "hsl(var(--primary))" : "hsl(var(--foreground) / .4)"} strokeWidth={strong ? 2 : 1} width={CELL - 4} x={location.cell[0] * CELL + 2} y={location.cell[1] * CELL + 2} />
          </g>
        );
      })}
      {shown.length > 1 ? (
        <polyline fill="none" points={shown.map((cell) => center(cell).join(",")).join(" ")} stroke="hsl(var(--accent-gold))" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
      ) : null}
      {/* Labels sit left of their cell, on a plate, after the path so neither covers the other. */}
      {scene.locations.map((location) => {
        const labelWidth = location.id.length * 6.4 + 6;
        const x = location.cell[0] * CELL - 3;
        const y = location.cell[1] * CELL + CELL / 2;
        return (
          <g key={`label-${location.id}`}>
            <rect fill="hsl(var(--surface-raised))" height="13" rx="2" width={labelWidth} x={x - labelWidth} y={y - 7} />
            <text className="font-code" dominantBaseline="central" fill="hsl(var(--foreground))" fontSize="10" textAnchor="end" x={x - 3} y={y}>{location.id}</text>
          </g>
        );
      })}
      {head ? <circle cx={center(head)[0]} cy={center(head)[1]} fill="hsl(var(--foreground))" r="6" stroke="hsl(var(--surface-raised))" strokeWidth="2" /> : null}
    </svg>
  );
}
