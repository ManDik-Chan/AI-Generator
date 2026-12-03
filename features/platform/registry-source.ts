import "server-only";

import { cache } from "react";

import { getRegistryDraft, getRegistryDraftHead, RegistryProtocolError } from "@/features/registry/protocol";
import { listRegistryProjects } from "@/features/registry/read";
import { createSupabaseServerClient } from "@/lib/auth/supabase/server";

/*
 * The signed-in viewer's real Project Registry projects, for the Projects dashboard.
 *
 * Every read goes through the existing Registry read commands with the viewer's own
 * access token: they verify the token with Supabase Auth, check the live session, the
 * viewer's internal-operator qualification and active project membership, all inside one
 * serializable transaction. Nothing here accepts a user ID, and nothing bypasses those checks.
 */

export type RegistryRole = "OWNER" | "EDITOR" | "REVIEWER" | "PUBLISHER" | "VIEWER";

export interface RegistryProjectItem {
  id: string;
  slug: string;
  visibility: "PRIVATE" | "PUBLIC" | "UNLISTED";
  roles: RegistryRole[];
  draft: { revision: number; state: "DRAFT" | "IN_REVIEW" | "PUBLISHED" | "ARCHIVED"; contentHash: string | null };
  /** From the saved draft manifest; null until the first draft content is saved. */
  manifest: { name: string; summary: string; version: string; category: string; capabilities: string[] } | null;
  sections: { id: string; kind: string; title: string }[];
}

/** Why the viewer has no Registry list: each maps to one honest message on the page. */
export type RegistryUnavailable = "DISABLED" | "NOT_QUALIFIED" | "SIGNED_OUT" | "UNAVAILABLE";

export type RegistryProjects = { status: "ok"; projects: RegistryProjectItem[] } | { status: RegistryUnavailable };

function reason(error: unknown): RegistryUnavailable {
  if (!(error instanceof RegistryProtocolError)) return "UNAVAILABLE";
  if (error.code === "DISABLED") return "DISABLED";
  if (error.code === "FORBIDDEN") return "NOT_QUALIFIED";
  if (error.code === "AUTH_REQUIRED") return "SIGNED_OUT";
  return "UNAVAILABLE";
}

async function accessToken() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function describe(token: string, summary: { id: string; slug: string; visibility: RegistryProjectItem["visibility"]; roles: RegistryRole[] }): Promise<RegistryProjectItem> {
  const head = await getRegistryDraftHead({ accessToken: token, projectId: summary.id });
  const base = { ...summary, draft: { revision: head.result.revision, state: head.result.state, contentHash: head.result.contentHash } };
  if (!head.result.contentHash) return { ...base, manifest: null, sections: [] };
  const { result } = await getRegistryDraft({ accessToken: token, projectId: summary.id });
  const { manifest, presentation } = result.payload;
  return {
    ...base,
    draft: { revision: result.revision, state: result.state, contentHash: base.draft.contentHash },
    manifest: { name: manifest.name, summary: manifest.summary, version: manifest.version, category: manifest.category, capabilities: [...manifest.capabilities] },
    sections: presentation.sections.map((section) => ({ id: section.id, kind: section.kind, title: section.title })),
  };
}

async function readMyRegistryProjects(): Promise<RegistryProjects> {
  const token = await accessToken();
  if (!token) return { status: "SIGNED_OUT" };
  try {
    const { result } = await listRegistryProjects({ accessToken: token, limit: 50 });
    const projects = [];
    for (const summary of result.items) projects.push(await describe(token, summary as Parameters<typeof describe>[1]));
    return { status: "ok", projects };
  } catch (error) {
    return { status: reason(error) };
  }
}

/** Projects the viewer is an active member of, with their saved draft manifest. Cached per request. */
export const listMyRegistryProjects = cache(readMyRegistryProjects);

/** One of the viewer's Registry projects by its immutable slug, or why it cannot be read. */
export async function getMyRegistryProjectBySlug(slug: string): Promise<{ status: "ok"; project: RegistryProjectItem | undefined } | { status: RegistryUnavailable }> {
  const list = await listMyRegistryProjects();
  if (list.status !== "ok") return list;
  return { status: "ok", project: list.projects.find((project) => project.slug === slug) };
}
