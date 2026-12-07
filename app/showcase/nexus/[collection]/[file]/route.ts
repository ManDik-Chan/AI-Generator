import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { canReadPrivateProject } from "@/features/platform/registry-source";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(_request: Request, { params }: { params: Promise<{ collection: string; file: string }> }) {
  const { collection, file } = await params;
  const scene = collection === "docs" && file === "scene.json";
  const doc = scene || (collection === "docs" && /^[a-z0-9-]+\.(?:md|csv)$/.test(file));
  const image = (collection === "console" || collection === "native") && /^[a-z0-9-]+\.webp$/.test(file);
  if ((!doc && !image) || !(await canReadPrivateProject("nexus"))) {
    return new Response(null, { status: 404, headers });
  }
  try {
    const path = doc ? join("features/nexus-live/evidence", file) : join("features/nexus-showcase/assets", collection, file);
    const bytes = await readFile(join(process.cwd(), path));
    return new Response(new Uint8Array(bytes), { headers: {
      ...headers,
      "X-Content-Type-Options": "nosniff",
      "Content-Type": scene ? "application/json" : doc ? "text/plain; charset=utf-8" : "image/webp",
    } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return new Response(null, { status: 404, headers });
  }
}
