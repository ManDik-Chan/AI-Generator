import "server-only";

import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { ShowcaseNav } from "@/components/showcase/showcase-nav";
import { SHOWCASE_BASE, showcaseModules } from "@/features/nexus-showcase/modules";

const items = [{ href: SHOWCASE_BASE, index: "00", label: "总览" },
  ...showcaseModules.map(({ href, index, name }) => ({ href, index, label: name }))];

/** The NEXUS project inside the signed-in workspace shell, with its own sub-navigation. */
export function NexusFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell mobileTitle="NEXUS" variant="full">
      <ShowcaseNav title="NEXUS" label="NEXUS 项目" baseHref={SHOWCASE_BASE} items={items} />
      {children}
    </AppShell>
  );
}
