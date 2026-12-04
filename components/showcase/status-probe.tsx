"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { readJsonStrings } from "./probe-response";

type Probe =
  | { state: "checking" }
  | { state: "live"; value: string; requestId: string | null }
  | { state: "absent"; detail: string };

interface ProbeProps {
  endpoint: string;
  path: string;
  label: string;
  fields: readonly (readonly string[])[];
  labels: { absent: string; invalidPrefix: string; invalidSuffix: string };
  liveBadge: ReactNode;
  livePrefix: string;
  liveSuffix: string;
  absentDetail: ReactNode;
}

export function StatusProbe({ endpoint, path, label, fields, labels, liveBadge, livePrefix, liveSuffix, absentDetail }: ProbeProps) {
  const [probe, setProbe] = useState<Probe>({ state: "checking" });

  const check = useCallback(async () => {
    setProbe({ state: "checking" });
    try {
      const response = await fetch(endpoint, { cache: "no-store", credentials: "omit", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
      const contentType = response.headers.get("content-type");
      const body = contentType?.includes("application/json") ? await response.json().catch(() => null) : null;
      const health = readJsonStrings(response.status, contentType, body, fields);
      if (health) setProbe({ state: "live", value: health[0], requestId: response.headers.get("x-request-id") });
      else setProbe({ state: "absent", detail: `${labels.invalidPrefix}${endpoint} 返回 ${response.status}${labels.invalidSuffix}` });
    } catch {
      setProbe({ state: "absent", detail: `${endpoint} 在 5 秒内没有应答。` });
    }
  }, [endpoint, fields, labels]);

  useEffect(() => { void check(); }, [check]);

  return (
    <div aria-live="polite" className="rounded-card bg-surface p-5 min-[821px]:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {probe.state === "live" ? liveBadge : null}
        {probe.state === "absent" ? <span className="demo-outline inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[.6875rem] font-medium leading-5 text-muted-foreground"><span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />{labels.absent}</span> : null}
        {probe.state === "checking" ? <span className="text-[.75rem] text-muted-foreground">正在检查 {endpoint} …</span> : null}
      </div>
      {probe.state === "live" ? (
        <>
          <p className="mt-3 text-[.875rem] leading-6">{livePrefix}<b className="font-medium">{probe.value}</b>{probe.requestId ? <> · 请求 <span className="font-code text-[.75rem]">{probe.requestId}</span></> : null}{liveSuffix}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="lg"><a href={path}>{label}<ArrowUpRight className="size-4" /></a></Button>
          </div>
        </>
      ) : null}
      {probe.state === "absent" ? (
        <>
          <p className="mt-3 text-[.875rem] leading-6">{probe.detail}{absentDetail}</p>
          <div className="mt-4"><Button onClick={() => void check()} size="sm" variant="outline"><RefreshCw className="size-3.5" />重新检查</Button></div>
        </>
      ) : null}
    </div>
  );
}
