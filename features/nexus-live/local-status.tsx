"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { NEXUS_LOCAL_PORT, nexusLocalApi, nexusLocalOrigin } from "./local";

type Status = "checking" | "connected" | "refused" | "unreachable";

const probe = (mode: RequestMode) => fetch(`${nexusLocalApi}/health`, {
  mode, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(3000),
});

/** Checks from the browser whether the viewer's local NEXUS answers this page, and explains how to fix it. */
export function NexusLocalStatus({ offline }: { offline?: string }) {
  const [status, setStatus] = useState<Status>("checking");
  const [page, setPage] = useState("");

  const check = useCallback(async () => {
    setStatus("checking");
    try {
      if ((await probe("cors")).ok) return setStatus("connected");
    } catch {
      // Down, blocked by the browser or refusing this origin: tell the last case apart below.
    }
    try {
      await probe("no-cors");
      setStatus("refused");
    } catch {
      setStatus("unreachable");
    }
  }, []);

  useEffect(() => {
    setPage(window.location.origin);
    void check();
  }, [check]);

  if (status === "checking") return <p className="text-caption" role="status">正在检测本机 NEXUS（{nexusLocalOrigin}）…</p>;
  if (status === "connected") return <p className="text-caption" role="status">已连接本机 NEXUS（{nexusLocalOrigin}）。业务数据只在本机与浏览器之间传输。</p>;

  return (
    <div className="space-y-3 rounded-card border border-amber-500/40 bg-surface p-4 text-sm leading-6" role="alert">
      <p className="font-medium">
        {status === "refused" ? `本机 NEXUS 正在运行，但没有允许本页来源 ${page}。` : `无法连接本机 NEXUS（${nexusLocalOrigin}）。`}
      </p>
      <ol className="list-decimal space-y-1 pl-5">
        {status === "refused" ? (
          <li>启动前把 <code className="font-code">{page}</code> 加入环境变量 <code className="font-code">NEXUS_ALLOWED_ORIGINS</code>（多个来源用英文逗号分隔），然后重新运行 Start-NEXUS.cmd。</li>
        ) : <>
          <li>启动本机 NEXUS：在 NEXUS 文件夹中双击 <code className="font-code">Start-NEXUS.cmd</code>，等窗口显示“NEXUS 已启动”后点“重新检测”。</li>
          <li>浏览器询问是否允许本网站“访问本地网络”或“本地网络设备”时，请选择“允许”。如果之前拒绝过，可在地址栏左侧的网站设置里改为允许。</li>
          <li>推荐使用最新版 Chrome 或 Edge。Safari 等浏览器可能直接拦截 HTTPS 页面访问本机 HTTP 地址。</li>
          <li>端口：托管控制台固定连接 {NEXUS_LOCAL_PORT} 端口，即启动器的默认端口。若用 <code className="font-code">--port</code> 或 <code className="font-code">NEXUS_HTTP_PORT</code> 改过端口，请改回 {NEXUS_LOCAL_PORT}，或直接打开本机地址 <code className="font-code">http://127.0.0.1:端口/nexus/</code>。</li>
        </>}
      </ol>
      {offline ? <p className="text-muted-foreground">未连接时：{offline}</p> : null}
      <Button onClick={() => void check()} size="sm" type="button" variant="outline">重新检测</Button>
    </div>
  );
}
