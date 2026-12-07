import { afterEach, describe, expect, it, vi } from "vitest";
import draft from "@/docs/handoffs/nexus-registry-draft.json";
import { validateDraftPayload } from "@/features/registry/contracts";
import { forwardNexus, nexusTarget, nexusUpstream } from "./connection";

const site = "https://aig.example";
const upstream = new URL("http://127.0.0.1:18080");
const path = ["api", "v1", "stock-records", "IN-001", "confirm"];
const target = nexusTarget(path, "POST")!;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("NEXUS runtime connection", () => {
  it("accepts only known console resources and business operations", () => {
    expect(target).toEqual({ path: path.join("/"), api: true });
    expect(nexusTarget(["assets", "runtime-core.esm-bundler-F7.js"], "GET")?.api).toBe(false);
    expect(nexusTarget(["api", "v1", "agent", "runs", "run-1", "trace"], "GET")?.api).toBe(true);
    for (const parts of [["..", "login"], ["assets", "bundle.js.map"], ["api", "v1", "admin"], ["api", "v1", "tasks", "a/b"]]) {
      expect(nexusTarget(parts, "GET")).toBeNull();
    }
    expect(nexusTarget(path, "GET")).toBeNull();
    expect(nexusTarget(["simulation"], "POST")).toBeNull();
  });

  it("requires a fixed HTTPS origin or a local loopback origin", () => {
    for (const bad of ["http://192.168.1.5:8080", "https://user@runtime.example", "https://runtime.example/nexus", "https://runtime.example?proxy=1"]) {
      vi.stubEnv("NEXUS_UPSTREAM_ORIGIN", bad);
      expect(nexusUpstream()).toBeNull();
    }
    vi.stubEnv("NEXUS_UPSTREAM_ORIGIN", upstream.origin);
    expect(nexusUpstream()?.origin).toBe(upstream.origin);
  });

  it("preserves Nexus revision and request semantics without AIG or upstream cookies", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{"data":{}}', { status: 412, headers: {
      "Content-Type": "application/json", "Set-Cookie": "upstream=secret", "X-Request-Id": "run-1", "WWW-Authenticate": "Bearer",
    } }));
    vi.stubGlobal("fetch", fetcher);
    const request = new Request(site + "/nexus/" + path.join("/") + "?x=1", { method: "POST", body: "{}",
      headers: { Origin: site, Cookie: "aig=secret", Authorization: "Bearer nexus", "If-Match": '"2"', "Idempotency-Key": "confirm-001", "Content-Type": "application/json" } });
    const response = await forwardNexus(request, target, upstream);
    const [url, { headers, method, body, redirect }] = fetcher.mock.calls[0];
    expect(url.href).toBe(upstream.origin + "/nexus/" + path.join("/") + "?x=1");
    expect({ method, body, redirect }).toEqual({ method: "POST", body: "{}", redirect: "manual" });
    expect(headers.get("cookie")).toBeNull();
    expect(headers.get("authorization")).toBe("Bearer nexus");
    expect(headers.get("if-match")).toBe('"2"');
    expect(headers.get("idempotency-key")).toBe("confirm-001");
    expect(response.status).toBe(412);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-security-policy")).toContain("form-action 'none'");
    expect(response.headers.get("x-request-id")).toBe("run-1");
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
  });

  it("refuses cross-origin writes and refuses to follow upstream redirects", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", site);
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { Location: "https://another.example" } }));
    vi.stubGlobal("fetch", fetcher);
    const url = site + "/nexus/" + path.join("/");
    expect((await forwardNexus(new Request(url, { method: "POST", headers: { Origin: "https://another.example" } }), target, upstream)).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
    const refused = await forwardNexus(new Request(url, { method: "POST", headers: { Origin: site } }), target, upstream);
    expect(refused.status).toBe(502);
    expect(refused.headers.has("location")).toBe(false);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("keeps the private draft valid against the existing Registry contract", () => {
    expect(validateDraftPayload(draft, { projectId: draft.manifest.projectId, slug: "nexus" }).manifest.visibility).toBe("PRIVATE");
  });
});
