import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { ShowcaseNav } from "@/features/nexus-showcase/components/showcase-nav";

/** The NEXUS project inside the signed-in workspace shell, with its own sub-navigation. */
export function NexusFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell mobileTitle="NEXUS" variant="full">
      <ShowcaseNav />
      {children}
    </AppShell>
  );
}
