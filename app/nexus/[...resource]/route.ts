import { forwardNexus, nexusConnectionError, nexusHeaders, nexusTarget, nexusUpstream } from "@/features/nexus-live/connection";
import { canReadPrivateProject } from "@/features/platform/registry-source";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function handle(request: Request, { params }: { params: Promise<{ resource: string[] }> }) {
  const target = nexusTarget((await params).resource, request.method);
  if (!target || !(await canReadPrivateProject("nexus"))) return new Response(null, { status: 404, headers: nexusHeaders });
  const upstream = nexusUpstream();
  if (!upstream) return nexusConnectionError(503, "此环境尚未配置 NEXUS 工作台。", target.api);
  return forwardNexus(request, target, upstream);
}

export { handle as GET, handle as HEAD, handle as POST, handle as PATCH, handle as DELETE };
