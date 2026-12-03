import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NexusFrame } from "@/features/nexus-showcase/components/nexus-frame";
import { moduleBySlug } from "@/features/nexus-showcase/modules";
import { NexusDigitalTwin } from "@/features/nexus-showcase/pages/digital-twin";
import { NexusDispatch } from "@/features/nexus-showcase/pages/dispatch";
import { NexusInventory } from "@/features/nexus-showcase/pages/inventory";
import { NexusOperations } from "@/features/nexus-showcase/pages/operations";
import { isNexusExperience, NEXUS_PROJECT_SLUG, type NexusExperience } from "@/features/nexus-showcase/project";
import { canReadMyRegistryProject, getMyRegistryProjectBySlug } from "@/features/platform/registry-source";
import { requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const experiences: Record<NexusExperience, () => React.JSX.Element> = {
  operations: NexusOperations,
  inventory: NexusInventory,
  dispatch: NexusDispatch,
  "digital-twin": NexusDigitalTwin,
};

type Params = Promise<{ slug: string; experience: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, experience } = await params;
  if (slug !== NEXUS_PROJECT_SLUG || !isNexusExperience(experience)) return { title: "项目" };
  if (!(await canReadMyRegistryProject(slug))) return { title: "项目" };
  const { module } = moduleBySlug(experience);
  return { title: `${module.name} · NEXUS`, description: module.summary };
}

/** One of a Registry project's bundled experiences. Readable only when the Registry returns the project. */
export default async function ProjectExperiencePage({ params }: { params: Params }) {
  await requireUser();
  const { slug, experience } = await params;
  if (slug !== NEXUS_PROJECT_SLUG || !isNexusExperience(experience)) notFound();
  const registry = await getMyRegistryProjectBySlug(slug);
  if (registry.status !== "ok" || !registry.project) notFound();
  const Experience = experiences[experience];
  return <NexusFrame><Experience /></NexusFrame>;
}
