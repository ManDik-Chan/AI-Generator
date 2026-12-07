"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

export interface WorkbenchModule {
  label: string;
  description: string;
  path: string;
}

export function ProjectWorkbench({ modules, prefix, readyMessage, navigateMessage }: {
  modules: WorkbenchModule[];
  prefix: string;
  readyMessage: string;
  navigateMessage: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const current = useRef<string | null>(null);
  const acknowledged = useRef(false);
  const [initial, setInitial] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  const send = (path: string) => frame.current?.contentWindow?.postMessage(
    { type: navigateMessage, path }, window.location.origin,
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== readyMessage) return;
      acknowledged.current = true;
      setStatus("ready");
      if (current.current) event.source?.postMessage({ type: navigateMessage, path: current.current }, { targetOrigin: event.origin });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [navigateMessage, readyMessage]);

  function select(path: string) {
    current.current = path;
    setActive(path);
    if (initial && status !== "unavailable") {
      if (acknowledged.current) send(path);
      return;
    }
    acknowledged.current = false;
    setStatus("loading");
    setInitial(path);
    // Retry the existing document when the selected module already supplied its URL.
    if (initial === path && frame.current) frame.current.src = prefix + path;
  }

  useEffect(() => {
    if (!initial || status !== "loading") return;
    const timeout = window.setTimeout(() => setStatus("unavailable"), 20_000);
    return () => window.clearTimeout(timeout);
  }, [initial, status]);

  return (
    <section aria-label="课程运行" className="space-y-4">
      <div className={modules.length === 1 ? "" : "grid gap-2 sm:grid-cols-2 xl:grid-cols-4"}>
        {modules.map(({ label, description, path }) => (
          <div className="rounded-card bg-surface p-4" key={path}>
            <Button aria-pressed={active === path} onClick={() => select(path)} size="sm" type="button" variant={active === path ? "default" : "outline"}>
              {label}
            </Button>
            <p className="mt-2 text-caption">{description}</p>
          </div>
        ))}
      </div>
      {initial ? <>
        <p className="text-caption" role="status">
          {status === "ready" ? "工作台已连接，请使用 NEXUS 账号登录。" : status === "loading" ? "正在连接工作台…" : "工作台暂时不可用，再选一次模块可重试。"}
        </p>
        <iframe
          className="h-[min(85dvh,68rem)] min-h-[32rem] w-full rounded-card border border-border/25 bg-white"
          onLoad={() => {
            if (frame.current?.contentDocument?.contentType === "text/plain") setStatus("unavailable");
          }}
          ref={frame}
          sandbox="allow-scripts allow-same-origin allow-downloads allow-forms"
          src={prefix + initial}
          title="课程工作台"
        />
      </> : null}
    </section>
  );
}
