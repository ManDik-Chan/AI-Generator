import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: { access_token: "token-a" } as { access_token: string } | null,
  list: vi.fn(),
  head: vi.fn(),
  draft: vi.fn(),
}));

vi.mock("@/lib/auth/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getSession: async () => ({ data: { session: mocks.session } }) } }),
}));
vi.mock("@/features/registry/read", () => ({ listRegistryProjects: mocks.list }));
vi.mock("@/features/registry/protocol", async () => {
  class RegistryProtocolError extends Error {
    constructor(public readonly code: string, public readonly status: number) { super(code); }
  }
  return { RegistryProtocolError, getRegistryDraftHead: mocks.head, getRegistryDraft: mocks.draft };
});

const { RegistryProtocolError } = await import("@/features/registry/protocol");
const { canReadMyRegistryProject, getMyRegistryProjectBySlug, listMyRegistryProjects } = await import("@/features/platform/registry-source");

const id = "0b0e6a3e-6d8e-4f3e-9d44-2b1a8f7c3c11";
const summary = { id, slug: "nexus", visibility: "PRIVATE", roles: ["OWNER"] };

describe("Registry source for the Projects dashboard", () => {
  beforeEach(() => {
    mocks.session = { access_token: "token-a" };
    mocks.list.mockReset(); mocks.head.mockReset(); mocks.draft.mockReset();
  });

  it("reads with the session's access token and returns the saved manifest", async () => {
    mocks.list.mockResolvedValue({ result: { items: [summary], nextCursor: null } });
    mocks.head.mockResolvedValue({ result: { id, projectId: id, revision: 3, state: "DRAFT", contentHash: "a".repeat(64) } });
    mocks.draft.mockResolvedValue({ result: { id, projectId: id, revision: 3, state: "DRAFT", payload: {
      manifest: { name: "NEXUS", summary: "s", version: "1.0.0", category: "SYSTEM", capabilities: ["SHOWCASE"] },
      presentation: { sections: [{ id: "operations", kind: "MARKDOWN", title: "仓储作业工作台" }] },
    } } });
    const result = await listMyRegistryProjects();
    expect(mocks.list).toHaveBeenCalledWith({ accessToken: "token-a", limit: 50 });
    expect(mocks.draft).toHaveBeenCalledWith({ accessToken: "token-a", projectId: id });
    expect(result).toMatchObject({ status: "ok", projects: [{ slug: "nexus", visibility: "PRIVATE", draft: { revision: 3 }, manifest: { name: "NEXUS" }, sections: [{ id: "operations" }] }] });
  });

  it("authorizes the requested slug across pages without loading other drafts", async () => {
    const cursor = "1b0e6a3e-6d8e-4f3e-9d44-2b1a8f7c3c11";
    mocks.list
      .mockResolvedValueOnce({ result: { items: [{ ...summary, id: cursor, slug: "other" }], nextCursor: cursor } })
      .mockResolvedValueOnce({ result: { items: [summary], nextCursor: null } });
    expect(await canReadMyRegistryProject("nexus")).toBe(true);
    expect(mocks.list).toHaveBeenLastCalledWith({ accessToken: "token-a", limit: 50, after: cursor });
    expect(mocks.head).not.toHaveBeenCalled();
    expect(mocks.draft).not.toHaveBeenCalled();
  });

  it("does not read draft content before the first save", async () => {
    mocks.list.mockResolvedValue({ result: { items: [summary], nextCursor: null } });
    mocks.head.mockResolvedValue({ result: { id, projectId: id, revision: 1, state: "DRAFT", contentHash: null } });
    const result = await getMyRegistryProjectBySlug("nexus");
    expect(mocks.draft).not.toHaveBeenCalled();
    expect(result).toMatchObject({ status: "ok", project: { manifest: null, sections: [] } });
  });

  it("maps every refusal to a status and never falls back to samples", async () => {
    for (const [code, status] of [["DISABLED", "DISABLED"], ["FORBIDDEN", "NOT_QUALIFIED"], ["AUTH_REQUIRED", "SIGNED_OUT"], ["UNAVAILABLE", "UNAVAILABLE"]]) {
      mocks.list.mockRejectedValueOnce(new RegistryProtocolError(code, 403));
      expect(await listMyRegistryProjects()).toEqual({ status });
    }
    mocks.list.mockRejectedValueOnce(new Error("socket"));
    expect(await listMyRegistryProjects()).toEqual({ status: "UNAVAILABLE" });
  });

  it("does not call the Registry without a session", async () => {
    mocks.session = null;
    expect(await listMyRegistryProjects()).toEqual({ status: "SIGNED_OUT" });
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it("returns no project for a slug the viewer is not a member of", async () => {
    mocks.list.mockResolvedValue({ result: { items: [], nextCursor: null } });
    expect(await getMyRegistryProjectBySlug("nexus")).toEqual({ status: "ok", project: undefined });
  });
});
