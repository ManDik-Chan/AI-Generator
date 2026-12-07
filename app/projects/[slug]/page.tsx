import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { nexusGatewayConfigured } from "@/features/nexus-live/connection";
import { NexusDefense, NexusDefenseEntry, NexusEvidence, NexusWorkbench, nexusArchitecture, nexusDocs } from "@/features/nexus-live/project";
import { ProjectConsole } from "@/features/platform/components/project-console";
import { RegistryProjectFacts, RegistryProjectOverview, registryEditorHref } from "@/features/platform/components/registry-projects";
import { getMyRegistryProjectBySlug, NEXUS_PROJECT_SLUG } from "@/features/platform/registry-source";
import { getMyProject } from "@/features/platform/source";
import type { PlatformProject } from "@/features/platform/types";
import { requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const registry = await getMyRegistryProjectBySlug(slug);
  const name = registry.status === "ok" ? registry.project?.manifest?.name ?? registry.project?.slug : undefined;
  return { title: name ?? getMyProject(slug).data?.name ?? "项目" };
}

export default async function ProjectConsolePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [, registry] = await Promise.all([requireUser(), getMyRegistryProjectBySlug(slug)]);

  const record = registry.status === "ok" ? registry.project : undefined;
  if (record) {
    const name = record.manifest?.name ?? record.slug;
    if (record.slug !== NEXUS_PROJECT_SLUG || record.visibility !== "PRIVATE") {
      return <AppShell mobileTitle={name} variant="wide"><RegistryProjectOverview project={record} /></AppShell>;
    }
    const summary = record.manifest?.summary ?? "草稿内容尚未写入。";
    const project: PlatformProject = {
      slug, name, summary, tagline: "", provenance: "real", visibility: record.visibility,
      category: record.manifest?.category ?? "other", owner: "", art: "slate",
      version: record.manifest?.version ?? "—", draftState: record.draft.state,
      updated: record.updatedAt.slice(0, 10), ownedByViewer: record.roles.includes("OWNER"),
      integration: "SHOWCASE", claims: record.manifest?.researchClaims ?? [], capabilities: [],
      architecture: nexusArchitecture, docs: nexusDocs,
      members: [{ name: "当前账户", roles: record.roles }],
      assets: [], releases: [], runs: [], tags: [], overview: [], benchmarks: [],
    };
    return <AppShell mobileTitle={name} variant="wide">
      <ProjectConsole mode="live" project={project} registry={{
        facts: <RegistryProjectFacts project={record} />, editorHref: registryEditorHref(record),
        runs: <NexusWorkbench />,
        evidence: <NexusEvidence />,
        defense: <NexusDefense />,
        defenseEntry: <NexusDefenseEntry />,
        integrationLabel: nexusGatewayConfigured() ? "NEXUS 实时工作台（服务端网关）" : "NEXUS 本机直连工作台",
      }} />
    </AppShell>;
  }

  // Otherwise the existing sample projects, still labelled as samples by ProjectConsole.
  const sample = getMyProject(slug).data;
  if (!sample) notFound();
  return <AppShell mobileTitle={sample.name} variant="wide"><ProjectConsole mode="live" project={sample} /></AppShell>;
}
