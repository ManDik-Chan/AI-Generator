import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { NexusFrame } from "@/features/nexus-showcase/components/nexus-frame";
import { pageFrame } from "@/features/nexus-showcase/components/parts";
import { NexusOverview } from "@/features/nexus-showcase/pages/overview";
import { NEXUS_PROJECT_SLUG } from "@/features/nexus-showcase/project";
import { ProjectConsole } from "@/features/platform/components/project-console";
import { RegistryProjectFacts, RegistryProjectOverview } from "@/features/platform/components/registry-projects";
import { getMyRegistryProjectBySlug } from "@/features/platform/registry-source";
import { getMyProject } from "@/features/platform/source";
import { requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const registry = await getMyRegistryProjectBySlug(slug);
  const name = registry.status === "ok" ? registry.project?.manifest?.name ?? registry.project?.slug : undefined;
  return { title: name ?? getMyProject(slug).data?.name ?? "项目" };
}

export default async function ProjectConsolePage({ params }: { params: Promise<{ slug: string }> }) {
  await requireUser();
  const { slug } = await params;

  // A persisted Registry project wins: it is only returned for an active member with live qualification.
  const registry = await getMyRegistryProjectBySlug(slug);
  const project = registry.status === "ok" ? registry.project : undefined;
  if (project && project.slug === NEXUS_PROJECT_SLUG) {
    return <NexusFrame><NexusOverview projectFacts={<div className={pageFrame}><RegistryProjectFacts project={project} /></div>} /></NexusFrame>;
  }
  if (project) return <AppShell mobileTitle={project.manifest?.name ?? project.slug} variant="wide"><RegistryProjectOverview project={project} /></AppShell>;

  // Otherwise the existing sample projects, still labelled as samples by ProjectConsole.
  const sample = getMyProject(slug).data;
  if (!sample) notFound();
  return <AppShell mobileTitle={sample.name} variant="wide"><ProjectConsole mode="live" project={sample} /></AppShell>;
}
