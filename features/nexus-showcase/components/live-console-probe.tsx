import "server-only";

import { readJsonStrings } from "@/components/showcase/probe-response";
import { StatusProbe } from "@/components/showcase/status-probe";
import { LIVE_CONSOLE_PATH, LIVE_HEALTH_PATH } from "@/features/nexus-showcase/modules";
import { EvidenceTag } from "./parts";

const fields = [["data", "database"], ["data", "status"], ["requestId"]] as const;

export function readHealth(status: number, contentType: string | null, body: unknown): { database: string } | null {
  const value = readJsonStrings(status, contentType, body, fields);
  return value ? { database: value[0] } : null;
}

export function LiveConsoleProbe({ path = LIVE_CONSOLE_PATH, label = "打开实时控制台" }: { path?: string; label?: string }) {
  return (
    <StatusProbe
      endpoint={LIVE_HEALTH_PATH} path={path} label={label} fields={fields}
      labels={{ absent: "此部署未接入 NEXUS", invalidPrefix: "此站点的 ", invalidSuffix: "，不是 NEXUS 服务。" }}
      liveBadge={<EvidenceTag kind="live">NEXUS 已接入此站点</EvidenceTag>}
      livePrefix="同源的 NEXUS 服务正在应答，数据库状态 "
      liveSuffix="。控制台使用独立的 NEXUS 账号登录，与 AIG 会话互不影响。"
      absentDetail={<>实时控制台需要按已确定的路由契约把 <span className="font-code text-[.8125rem]">/nexus/</span> 转发到 NEXUS WAR；在那之前，本页只展示冻结版本的运行记录，不提供实时操作。</>}
    />
  );
}
