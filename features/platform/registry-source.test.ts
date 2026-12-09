import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegistryProtocolError } from "@/features/registry/protocol";
import { canReadPrivateProject, getMyRegistryProjectBySlug, listMyRegistryProjects } from "./registry-source";

const mocks = vi.hoisted(() => ({
  session: { access_token: "token-a" } as { access_token: string } | null,
  list: vi.fn(),
  bySlug: vi.fn(),
}));

vi.mock("@/lib/auth/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getSession: async () => ({ data: { session: mocks.session } }) } }),
}));
vi.mock("@/features/registry/read", () => ({ listRegistryProjectCards: mocks.list, readRegistryProjectBySlug: mocks.bySlug }));

const summary = { id: "0b0e6a3e-6d8e-4f3e-9d44-2b1a8f7c3c11", slug: "nexus", visibility: "PRIVATE", roles: ["OWNER"] };
const saved = { ...summary, draft: { revision: 3, state: "DRAFT", contentHash: "a".repeat(64) }, content: {
  manifest: { name: "NEXUS", summary: "s", version: "2.0.0", category: "software", capabilities: ["presentation.read"] },
  presentation: { sections: [] },
} };

describe("Registry source for the Projects dashboard", () => {
  beforeEach(() => {
    mocks.session = { access_token: "token-a" };
    mocks.list.mockReset();
    mocks.bySlug.mockReset();
  });

  it("reads paged persisted manifests with the viewer token and no per-project lookups", async () => {
    mocks.list.mockResolvedValueOnce({ items: [saved], nextCursor: summary.id }).mockResolvedValueOnce({ items: [], nextCursor: null });
    expect(await listMyRegistryProjects()).toMatchObject({
      status: "ok", projects: [{ slug: "nexus", visibility: "PRIVATE", draft: { revision: 3 }, manifest: { name: "NEXUS" } }],
    });
    expect(mocks.list.mock.calls).toEqual([
      [{ accessToken: "token-a", limit: 50, after: undefined }],
      [{ accessToken: "token-a", limit: 50, after: summary.id }],
    ]);
    expect(mocks.bySlug).not.toHaveBeenCalled();
  });

  it("authorizes runtime by direct private slug without loading draft content", async () => {
    mocks.bySlug.mockResolvedValueOnce(summary).mockResolvedValueOnce({ ...summary, visibility: "PUBLIC" })
      .mockResolvedValueOnce({ ...summary, roles: ["VIEWER"] }).mockResolvedValueOnce({ ...summary, roles: [] })
      .mockResolvedValueOnce(undefined).mockRejectedValueOnce(new RegistryProtocolError("FORBIDDEN", 403));
    for (const authorized of [true, false, true, false, false, false]) expect(await canReadPrivateProject("nexus")).toBe(authorized);
    expect(mocks.bySlug).toHaveBeenCalledWith("token-a", "nexus", false);
    expect(mocks.list).not.toHaveBeenCalled();
  });

  it("returns empty metadata before the first save", async () => {
    mocks.bySlug.mockResolvedValue({ ...summary, draft: { revision: 1, state: "DRAFT", contentHash: null }, content: null });
    expect(await getMyRegistryProjectBySlug("nexus")).toMatchObject({ status: "ok", project: { manifest: null } });
    expect(mocks.bySlug).toHaveBeenCalledExactlyOnceWith("token-a", "nexus", true);
  });

  it("maps refusals to statuses without sample data", async () => {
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
    expect(await canReadPrivateProject("nexus")).toBe(false);
    expect(mocks.list).not.toHaveBeenCalled();
    expect(mocks.bySlug).not.toHaveBeenCalled();
  });

  it("returns no project for a slug the viewer is not a member of", async () => {
    mocks.bySlug.mockResolvedValue(undefined);
    expect(await getMyRegistryProjectBySlug("nexus")).toEqual({ status: "ok", project: undefined });
  });
});
