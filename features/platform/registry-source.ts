import "server-only";

import { cache } from "react";

import { RegistryProtocolError } from "@/features/registry/protocol";
import { listRegistryProjectCards, readRegistryProjectBySlug } from "@/features/registry/read";
import { createSupabaseServerClient } from "@/lib/auth/supabase/server";

export const NEXUS_PROJECT_SLUG = "nexus";

function canShowNexus(project: { slug: string; visibility: string; roles: readonly string[] }) {
  return project.slug !== NEXUS_PROJECT_SLUG
    // Private to its project members: the Registry only returns projects the viewer actively belongs to.
    || (project.visibility === "PRIVATE" && project.roles.length > 0);
}

type RegistryCard = NonNullable<Awaited<ReturnType<typeof listRegistryProjectCards>>["items"][number]>;

function describe({ content, ...card }: RegistryCard) {
  const manifest = content?.manifest;
  return {
    ...card,
    sections: content?.presentation.sections.map(({ id, kind, title }) => ({ id, kind, title })) ?? [],
    manifest: manifest ? {
      name: manifest.name, summary: manifest.summary, version: manifest.version,
      category: manifest.category, capabilities: manifest.capabilities,
      researchClaims: manifest.researchClaims,
    } : null,
  };
}

export type RegistryProjectItem = ReturnType<typeof describe>;
export type RegistryUnavailable = "DISABLED" | "NOT_QUALIFIED" | "SIGNED_OUT" | "UNAVAILABLE";
export type RegistryProjects = { status: "ok"; projects: RegistryProjectItem[] } | { status: RegistryUnavailable };

function reason(error: unknown): RegistryUnavailable {
  if (!(error instanceof RegistryProtocolError)) return "UNAVAILABLE";
  if (error.code === "DISABLED") return "DISABLED";
  if (error.code === "FORBIDDEN") return "NOT_QUALIFIED";
  if (error.code === "AUTH_REQUIRED") return "SIGNED_OUT";
  return "UNAVAILABLE";
}

const accessToken = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getSession();
  return error ? null : data.session?.access_token ?? null;
});

export const listMyRegistryProjects = cache(async (): Promise<RegistryProjects> => {
  try {
    const token = await accessToken();
    if (!token) return { status: "SIGNED_OUT" };
    const projects: RegistryProjectItem[] = [];
    let after: string | null = null;
    do {
      const page = await listRegistryProjectCards({ accessToken: token, limit: 50, after: after ?? undefined });
      projects.push(...page.items.filter(canShowNexus).map(describe));
      after = page.nextCursor;
    } while (after);
    return { status: "ok", projects };
  } catch (error) {
    return { status: reason(error) };
  }
});

export const getMyRegistryProjectBySlug = cache(async (slug: string): Promise<
  { status: "ok"; project: RegistryProjectItem | undefined } | { status: RegistryUnavailable }
> => {
  try {
    const token = await accessToken();
    if (!token) return { status: "SIGNED_OUT" };
    const card = await readRegistryProjectBySlug(token, slug, true);
    return { status: "ok", project: card && canShowNexus(card) ? describe(card) : undefined };
  } catch (error) {
    return { status: reason(error) };
  }
});

/** Live Registry checks for every protected runtime or evidence request. */
export async function canReadPrivateProject(slug: string) {
  try {
    const token = await accessToken();
    const project = token ? await readRegistryProjectBySlug(token, slug, false) : undefined;
    return !!project && project.visibility === "PRIVATE" && canShowNexus(project);
  } catch {
    return false;
  }
}
