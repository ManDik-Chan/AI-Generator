import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { NEXUS_PROJECT_SLUG } from "@/features/nexus-showcase/project";
import { canReadMyRegistryProject } from "@/features/platform/registry-source";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(_request: Request, { params }: { params: Promise<{ collection: string; file: string }> }) {
  const { collection, file } = await params;
  if ((collection !== "console" && collection !== "native") || !/^[a-z0-9-]+\.webp$/.test(file)
    || !(await canReadMyRegistryProject(NEXUS_PROJECT_SLUG))) {
    return new Response(null, { status: 404, headers });
  }
  try {
    const bytes = await readFile(join(process.cwd(), "features/nexus-showcase/assets", collection, file));
    return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return new Response(null, { status: 404, headers });
  }
}
