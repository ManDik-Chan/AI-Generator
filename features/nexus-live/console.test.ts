import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import manifest from "./console/manifest.json";
import { nexusDirectHeaders, nexusGatewayConfigured, nexusHeaders } from "./connection";
import { nexusConsoleFile, serveNexusConsole } from "./console";

const canRead = vi.hoisted(() => vi.fn());
vi.mock("@/features/platform/registry-source", () => ({ canReadPrivateProject: canRead }));

const root = join(process.cwd(), "features/nexus-live/console/files");
const listed = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory() ? listed(join(dir, entry.name)) : [relative(root, join(dir, entry.name)).replaceAll("\\", "/")]);
const script = manifest.files.find(file => /^assets\/index-[\w-]+\.js$/.test(file.path))!.path;
const call = async (method: string, resource: string[]) => {
  const { GET } = await import("@/app/nexus/[...resource]/route");
  return GET(new Request("https://aig.example/nexus/" + resource.join("/"), { method }), { params: Promise.resolve({ resource }) });
};

afterEach(() => {
  vi.unstubAllEnvs();
  canRead.mockReset();
});

describe("hosted NEXUS console", () => {
  it("records the exact build it serves", () => {
    expect(manifest.source.commit).toBe("b57568b63918e4996b19750821dfc7196ff7c31b");
    expect(manifest.source.env).toEqual({ NEXUS_API_ORIGIN: "http://127.0.0.1:18080", NEXUS_BASE: "/nexus/" });
    expect(listed(root).sort()).toEqual(manifest.files.map(file => file.path).sort());
    for (const file of manifest.files) {
      expect(createHash("sha256").update(readFileSync(join(root, file.path))).digest("hex"), file.path).toBe(file.sha256);
    }
    const bundle = readFileSync(join(root, script), "utf8");
    expect(bundle).toContain("http://127.0.0.1:18080");
    for (const action of "ABCDEFGH") expect(bundle).toContain(`lora_${action}`);
    expect(bundle).toContain("check_capacity");
    expect(bundle).toContain("目标容量未通过复核");
  });

  it("allows the console to reach only the fixed local backend in direct mode", () => {
    expect(nexusDirectHeaders["Content-Security-Policy"]).toContain("connect-src 'self' http://127.0.0.1:18080 http://localhost:18080;");
    expect(nexusHeaders["Content-Security-Policy"]).toContain("connect-src 'self';");
    for (const directive of ["script-src 'self'", "frame-ancestors 'self'", "object-src 'none'", "base-uri 'none'"]) {
      expect(nexusDirectHeaders["Content-Security-Policy"]).toContain(directive);
    }
  });

  it("uses the gateway only when an upstream is configured", () => {
    expect(nexusGatewayConfigured()).toBe(false);
    vi.stubEnv("NEXUS_UPSTREAM_ORIGIN", "https://runtime.example");
    expect(nexusGatewayConfigured()).toBe(true);
  });

  it("serves console pages as the recorded index and hashed assets as named", async () => {
    expect(nexusConsoleFile("overview")).toBe("index.html");
    expect(nexusConsoleFile("tasks/T-1")).toBe("index.html");
    expect(nexusConsoleFile("assets/missing.js")).toBeNull();
    const page = await serveNexusConsole("simulation", "GET");
    expect(page.headers.get("content-type")).toContain("text/html");
    expect(page.headers.get("cache-control")).toBe("private, no-store");
    expect(await page.text()).toContain(`src="/nexus/${script}"`);
    const asset = await serveNexusConsole(script, "HEAD");
    expect(asset.headers.get("content-type")).toContain("text/javascript");
    expect(asset.headers.get("cache-control")).toContain("private");
    expect(asset.body).toBeNull();
    expect((await serveNexusConsole("assets/missing.js", "GET")).status).toBe(404);
  });

  it("keeps the console private and never answers business requests in direct mode", async () => {
    canRead.mockResolvedValue(false);
    expect((await call("GET", ["overview"])).status).toBe(404);
    canRead.mockResolvedValue(true);
    const page = await call("GET", ["overview"]);
    expect(page.status).toBe(200);
    expect(page.headers.get("content-security-policy")).toContain("http://127.0.0.1:18080");
    expect((await call("GET", ["api", "v1", "health"])).status).toBe(404);
    expect((await call("GET", ["LICENSES.txt"])).status).toBe(404);
  });

  it("keeps the optional gateway behind its configuration", async () => {
    canRead.mockResolvedValue(true);
    vi.stubEnv("NEXUS_UPSTREAM_ORIGIN", "http://192.168.1.5:8080");
    const response = await call("GET", ["api", "v1", "health"]);
    expect(response.status).toBe(503);
    expect(response.headers.get("content-security-policy")).toContain("connect-src 'self';");
  });
});
