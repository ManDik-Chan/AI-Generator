import { forwardNexus, nexusConnectionError, nexusDirectHeaders, nexusGatewayConfigured, nexusHeaders, nexusTarget, nexusUpstream } from "@/features/nexus-live/connection";
import { serveNexusConsole } from "@/features/nexus-live/console";
import { canReadPrivateProject } from "@/features/platform/registry-source";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function handle(request: Request, { params }: { params: Promise<{ resource: string[] }> }) {
  const gateway = nexusGatewayConfigured();
  const target = nexusTarget((await params).resource, request.method);
  if (!target || !(await canReadPrivateProject("nexus"))) return new Response(null, { status: 404, headers: gateway ? nexusHeaders : nexusDirectHeaders });
  if (!gateway) {
    // Local direct mode: AIG serves only the console files. Business requests go from the browser to the
    // viewer's own NEXUS backend and never reach this server.
    if (target.api) return new Response(null, { status: 404, headers: nexusDirectHeaders });
    return serveNexusConsole(target.path, request.method);
  }
  const upstream = nexusUpstream();
  if (!upstream) return nexusConnectionError(503, "此环境的 NEXUS 网关配置无效。", target.api);
  return forwardNexus(request, target, upstream);
}

export { handle as GET, handle as HEAD, handle as POST, handle as PATCH, handle as DELETE };
