"use client";

import { ExternalLink, Maximize2, Minimize2 } from "lucide-react";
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
  // Full screen only restyles the same frame, so the workbench keeps its page, session and in-flight work.
  const [expanded, setExpanded] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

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
    if (!expanded) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [expanded]);

  // Bring a newly opened workbench fully into view instead of leaving it half below the fold.
  useEffect(() => {
    if (initial) shell.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [initial]);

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
      {initial ? <div
        className={expanded
          ? "fixed inset-0 z-[100] flex flex-col bg-background"
          : "flex scroll-mt-20 flex-col overflow-hidden rounded-card border border-border/25"}
        ref={shell}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-border/25 bg-surface px-3 py-2">
          <p className="mr-auto text-caption" role="status">
            {status === "ready" ? "工作台已连接，请使用 NEXUS 账号登录。" : status === "loading" ? "正在连接工作台…" : "工作台暂时不可用，再选一次模块可重试。"}
          </p>
          <Button onClick={() => setExpanded(value => !value)} size="sm" type="button" variant="outline">
            {expanded ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
            {expanded ? "退出全屏（Esc）" : "全屏"}
          </Button>
          <Button asChild size="sm" variant="ghost">
            <a href={prefix + (active ?? initial)} rel="noopener" target="_blank" title="在新标签页单独打开，需要重新登录 NEXUS">
              <ExternalLink aria-hidden className="size-4" />新标签页打开
            </a>
          </Button>
        </div>
        <iframe
          className={expanded ? "min-h-0 w-full flex-1 bg-white" : "h-[calc(100dvh-8rem)] min-h-[32rem] w-full bg-white"}
          onLoad={() => {
            if (frame.current?.contentDocument?.contentType === "text/plain") setStatus("unavailable");
          }}
          ref={frame}
          sandbox="allow-scripts allow-same-origin allow-downloads allow-forms"
          src={prefix + initial}
          title="课程工作台"
        />
      </div> : null}
    </section>
  );
}
