"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EvidenceTag } from "@/features/nexus-showcase/components/parts";
import { LIVE_CONSOLE_PATH, LIVE_HEALTH_PATH } from "@/features/nexus-showcase/modules";

type Probe =
  | { state: "checking" }
  | { state: "live"; database: string; requestId: string | null }
  | { state: "absent"; detail: string };

/**
 * Accepts only NEXUS's own health envelope (contract 2.0.0 getHealth:
 * { data: { status, database }, requestId }), never AIG's 404 page or a proxy error.
 */
export function readHealth(status: number, contentType: string | null, body: unknown): { database: string } | null {
  if (status !== 200 || !contentType?.includes("application/json")) return null;
  if (!body || typeof body !== "object") return null;
  const envelope = body as { data?: unknown; requestId?: unknown };
  if (typeof envelope.requestId !== "string" || !envelope.data || typeof envelope.data !== "object") return null;
  const data = envelope.data as Record<string, unknown>;
  if (typeof data.status !== "string" || typeof data.database !== "string") return null;
  return { database: data.database };
}

/**
 * Asks the same origin whether the NEXUS ingress is deployed. It sends no credentials and
 * reads only the public health endpoint. Without the ingress the live console is not offered.
 */
export function LiveConsoleProbe({ path = LIVE_CONSOLE_PATH, label = "打开实时控制台" }: { path?: string; label?: string }) {
  const [probe, setProbe] = useState<Probe>({ state: "checking" });

  const check = useCallback(async () => {
    setProbe({ state: "checking" });
    try {
      const response = await fetch(LIVE_HEALTH_PATH, { cache: "no-store", credentials: "omit", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
      const contentType = response.headers.get("content-type");
      const body = contentType?.includes("application/json") ? await response.json().catch(() => null) : null;
      const health = readHealth(response.status, contentType, body);
      if (health) setProbe({ state: "live", database: health.database, requestId: response.headers.get("x-request-id") });
      else setProbe({ state: "absent", detail: `此站点的 ${LIVE_HEALTH_PATH} 返回 ${response.status}，不是 NEXUS 服务。` });
    } catch {
      setProbe({ state: "absent", detail: `${LIVE_HEALTH_PATH} 在 5 秒内没有应答。` });
    }
  }, []);

  useEffect(() => { void check(); }, [check]);

  return (
    <div aria-live="polite" className="rounded-card bg-surface p-5 min-[821px]:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {probe.state === "live" ? <EvidenceTag kind="live">NEXUS 已接入此站点</EvidenceTag> : null}
        {probe.state === "absent" ? <span className="demo-outline inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[.6875rem] font-medium leading-5 text-muted-foreground"><span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />此部署未接入 NEXUS</span> : null}
        {probe.state === "checking" ? <span className="text-[.75rem] text-muted-foreground">正在检查 {LIVE_HEALTH_PATH} …</span> : null}
      </div>
      {probe.state === "live" ? (
        <>
          <p className="mt-3 text-[.875rem] leading-6">同源的 NEXUS 服务正在应答，数据库状态 <b className="font-medium">{probe.database}</b>{probe.requestId ? <> · 请求 <span className="font-code text-[.75rem]">{probe.requestId}</span></> : null}。控制台使用独立的 NEXUS 账号登录，与 AIG 会话互不影响。</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="lg"><a href={path}>{label}<ArrowUpRight className="size-4" /></a></Button>
          </div>
        </>
      ) : null}
      {probe.state === "absent" ? (
        <>
          <p className="mt-3 text-[.875rem] leading-6">{probe.detail}实时控制台需要按已确定的路由契约把 <span className="font-code text-[.8125rem]">/nexus/</span> 转发到 NEXUS WAR；在那之前，本页只展示冻结版本的运行记录，不提供实时操作。</p>
          <div className="mt-4"><Button onClick={() => void check()} size="sm" variant="outline"><RefreshCw className="size-3.5" />重新检查</Button></div>
        </>
      ) : null}
    </div>
  );
}
