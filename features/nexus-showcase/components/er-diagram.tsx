import "server-only";

import { relations, tables, type Table } from "@/features/nexus-showcase/data/inventory";

const W = 262;
const HEAD = 30;
const ROW = 17;

const position: Record<string, [number, number]> = {
  warehouses: [20, 20],
  warehouse_settings: [20, 150],
  users: [20, 330],
  auth_sessions: [20, 476],
  locations: [336, 20],
  products: [336, 165],
  product_settings: [336, 300],
  inventory: [652, 20],
  inbound_records: [652, 165],
  stock_ledger: [652, 360],
  transport_tasks: [968, 20],
  idempotency_records: [968, 240],
  operation_events: [968, 380],
};

const groupFill: Record<Table["group"], string> = {
  catalog: "hsl(var(--tint-sky) / .55)",
  stock: "hsl(var(--tint-lime) / .7)",
  task: "hsl(var(--tint-peach) / .55)",
  access: "hsl(var(--tint-stone))",
};

const height = (table: Table) => HEAD + table.columns.length * ROW + 8;

function anchor(from: string, to: string) {
  const a = tables.find((t) => t.name === from)!;
  const b = tables.find((t) => t.name === to)!;
  const [ax, ay] = position[from];
  const [bx, by] = position[to];
  const ac = [ax + W / 2, ay + height(a) / 2];
  const bc = [bx + W / 2, by + height(b) / 2];
  if (Math.abs(ax - bx) < 10) {
    // Same column: bottom of the upper box to the top of the lower one.
    const [upper, lower] = ay < by ? [[ax, ay, a], [bx, by, b]] as const : [[bx, by, b], [ax, ay, a]] as const;
    return { x1: upper[0] + 36, y1: upper[1] + height(upper[2]), x2: lower[0] + 36, y2: lower[1], mid: [upper[0] + 44, (upper[1] + height(upper[2]) + lower[1]) / 2 + 4], align: "start" as const };
  }
  const leftToRight = ac[0] < bc[0];
  const x1 = leftToRight ? ax + W : ax;
  const x2 = leftToRight ? bx : bx + W;
  return { x1, y1: ac[1], x2, y2: bc[1], mid: [(x1 + x2) / 2, (ac[1] + bc[1]) / 2 - 6], align: "middle" as const };
}

/** Entity relationships of the NEXUS schema (backend/sql 001–007), drawn from the table list. */
export function ErDiagram() {
  return (
    <svg aria-labelledby="er-title er-desc" className="block h-auto w-full min-w-[56rem]" role="img" viewBox="0 0 1250 600">
      <title id="er-title">NEXUS 数据库实体关系</title>
      <desc id="er-desc">仓库、仓位、商品、库存、入库单、调拨任务、库存流水、幂等记录、操作审计、用户与会话之间的外键关系。</desc>
      {relations.map(([from, to, cardinality]) => {
        const line = anchor(from, to);
        return (
          <g key={from + to}>
            <path d={`M${line.x1},${line.y1} C${(line.x1 + line.x2) / 2},${line.y1} ${(line.x1 + line.x2) / 2},${line.y2} ${line.x2},${line.y2}`} fill="none" stroke="hsl(var(--foreground) / .45)" strokeWidth="1.25" />
            <circle cx={line.x2} cy={line.y2} fill="hsl(var(--foreground))" r="3" />
            <text className="font-code" fill="hsl(var(--muted-foreground))" fontSize="10" textAnchor={line.align} x={line.mid[0]} y={line.mid[1]}>{cardinality}</text>
          </g>
        );
      })}
      {tables.map((table) => {
        const [x, y] = position[table.name];
        return (
          <g key={table.name}>
            <rect fill="hsl(var(--surface-raised))" height={height(table)} rx="4" stroke="hsl(var(--foreground) / .22)" width={W} x={x} y={y} />
            <path d={`M${x + 4},${y} h${W - 8} a4,4 0 0 1 4,4 v${HEAD - 4} h-${W} v-${HEAD - 4} a4,4 0 0 1 4,-4 z`} fill={groupFill[table.group]} />
            <text className="font-code" fill="hsl(var(--foreground))" fontSize="12.5" fontWeight="600" x={x + 12} y={y + 20}>{table.name}</text>
            {table.columns.map((column, index) => (
              <text className="font-code" fill={/PK|FK|UK/.test(column) ? "hsl(var(--foreground))" : "hsl(var(--muted-foreground))"} fontSize="10.5" key={column} x={x + 12} y={y + HEAD + 14 + index * ROW}>{column}</text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
