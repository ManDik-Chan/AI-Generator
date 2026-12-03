import "server-only";

/*
 * contracts/fixtures warehouse-demo scene (schemaVersion 1), the same JSON the native renderer
 * loads beside Nexus.exe and the server validates routes against. Cells are [column, row].
 */
export type Cell = readonly [number, number];

export const scene = {
  id: "warehouse-demo",
  width: 20,
  height: 12,
  blocked: [[3, 3], [3, 4], [14, 8], [16, 8], [15, 7], [15, 9]] as Cell[],
  locations: [
    { id: "A-01", cell: [2, 3] as Cell },
    { id: "B-02", cell: [5, 4] as Cell },
    { id: "C-03", cell: [2, 4] as Cell },
    { id: "D-04", cell: [15, 8] as Cell },
  ],
  robot: { id: "AGV-01", cell: [2, 3] as Cell },
} as const;
