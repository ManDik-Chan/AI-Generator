import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-chrome";
import { ShowcaseNav } from "@/features/nexus-showcase/components/showcase-nav";

export const metadata: Metadata = {
  title: { default: "NEXUS 技术展示", template: "%s · NEXUS · AI-Generator" },
  description: "NEXUS 仓储智能调度系统：作业工作台、事务型库存服务、智能调度 Agent 与原生 OpenGL 数字孪生。",
  // Integration preview: kept out of search until the owner approves the release.
  robots: { index: false, follow: false },
};

// Public and static: the showcase reads no session and no user data. Only the live-console
// probe talks to /nexus/api/v1/health, from the visitor's browser, without credentials.
export default function NexusShowcaseLayout({ children }: { children: ReactNode }) {
  return (
    <div className="premium-shell relative z-[1] min-h-[var(--app-height)]">
      <SiteHeader />
      <ShowcaseNav />
      <main className="relative z-[1]">{children}</main>
      <SiteFooter />
    </div>
  );
}
