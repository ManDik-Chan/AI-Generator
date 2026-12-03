import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { readHealth } from "@/features/nexus-showcase/components/live-console-probe";
import { agentBenchmark } from "@/features/nexus-showcase/data/agent-benchmark";
import { comparisons, frameRow, frameRows, sequenceTimes } from "@/features/nexus-showcase/data/graphics";
import { inboundSteps, relations, tables } from "@/features/nexus-showcase/data/inventory";
import { scene } from "@/features/nexus-showcase/data/scene";
import { LIVE_CONSOLE_PATH, SHOWCASE_BASE, showcaseModules } from "@/features/nexus-showcase/modules";

const ROOT = join(__dirname, "../..");
const publicFile = (src: string) => join(ROOT, "public", src);
const sources = () => readdirSync(join(ROOT, "app/showcase/nexus"), { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => readFileSync(join(ROOT, "app/showcase/nexus", file), "utf8"))
  .concat(readdirSync(join(ROOT, "features/nexus-showcase/components")).map((file) => readFileSync(join(ROOT, "features/nexus-showcase/components", file), "utf8")));

describe("live console probe", () => {
  const health = { data: { status: "UP", database: "UP" }, requestId: "00000000-0000-4000-8000-000000000002" };

  it("accepts only the NEXUS health envelope", () => {
    expect(readHealth(200, "application/json", health)).toEqual({ database: "UP" });
    expect(readHealth(200, "application/json; charset=utf-8", health)).toEqual({ database: "UP" });
  });

  it("rejects AIG's own pages, errors and look-alikes", () => {
    expect(readHealth(404, "text/html", null)).toBeNull();
    expect(readHealth(200, "text/html", health)).toBeNull();
    expect(readHealth(503, "application/json", health)).toBeNull();
    expect(readHealth(200, "application/json", { data: { status: "UP" }, requestId: "x" })).toBeNull();
    expect(readHealth(200, "application/json", { data: { status: "UP", database: "UP" } })).toBeNull();
    expect(readHealth(200, "application/json", { ok: true })).toBeNull();
  });

  it("stays on the reserved /nexus/ ingress path and never sends credentials", () => {
    expect(LIVE_CONSOLE_PATH).toBe("/nexus/");
    const probe = readFileSync(join(ROOT, "features/nexus-showcase/components/live-console-probe.tsx"), "utf8");
    expect(probe).toContain('credentials: "omit"');
    expect(probe).not.toMatch(/Authorization|localStorage|sessionStorage|document\.cookie/);
  });
});

describe("agent benchmark extract", () => {
  it("matches the published Phase 4 figures", () => {
    const { original, holdout } = agentBenchmark.statistics;
    expect([original.tools.passed, original.tools.total]).toEqual([60, 60]);
    expect([original.fixed.passed, original.noTools.passed]).toEqual([56, 0]);
    expect([holdout.tools.passed, holdout.tools.total]).toEqual([22, 24]);
    expect([holdout.fixed.passed, holdout.noTools.passed]).toEqual([20, 1]);
    expect(agentBenchmark.model).toBe("qwen2-7b-instruct-q4_k_m.gguf");
  });

  it("keeps both holdout failures visible next to the passing cases", () => {
    const failures = agentBenchmark.cases.filter((item) => !item.tools.pass).map((item) => item.id);
    expect(failures).toEqual(["normal-6", "stockOrCapacity-3"]);
    for (const item of agentBenchmark.cases) {
      expect(item.trace.length).toBeGreaterThan(0);
      expect(item.trace.map((step) => step.sequence)).toEqual(item.trace.map((_, index) => index + 1));
    }
  });

  it("only draws recorded routes that stay on walkable cells of the scene", () => {
    const blocked = new Set(scene.blocked.map((cell) => cell.join()));
    for (const item of agentBenchmark.cases) {
      const path = item.tools.plan?.path;
      if (!path) continue;
      expect(path.length - 1).toBe(item.tools.plan?.steps);
      for (const cell of path) {
        expect(blocked.has(cell.join())).toBe(false);
        expect(cell[0]).toBeGreaterThanOrEqual(0);
        expect(cell[0]).toBeLessThan(scene.width);
        expect(cell[1]).toBeGreaterThanOrEqual(0);
        expect(cell[1]).toBeLessThan(scene.height);
      }
    }
  });
});

describe("native renderer evidence", () => {
  it("has a baseline and a differing frame for every comparison", () => {
    for (const comparison of comparisons) {
      const base = frameRow(comparison.camera, "baseline");
      const variant = frameRow(comparison.camera, comparison.id);
      expect(base?.changedPixels).toBe(0);
      expect(variant?.changedPixels).toBeGreaterThan(0);
      expect(variant?.frameHash).not.toBe(base?.frameHash);
    }
    expect(new Set(frameRows.map((row) => row.frameHash)).size).toBe(frameRows.length);
  });

  it("ships every native capture and frame-sequence image it references", () => {
    for (const row of frameRows) expect(existsSync(publicFile(`showcase/nexus/native/${row.camera}-${row.experiment}.webp`)), row.experiment).toBe(true);
    for (const camera of ["hierarchy", "overview"]) {
      for (const time of sequenceTimes) expect(existsSync(publicFile(`showcase/nexus/native/seq-${camera}-${time.replace(".", "")}.webp`))).toBe(true);
    }
  });
});

describe("inventory service data", () => {
  it("only relates tables it lists", () => {
    const names = new Set(tables.map((table) => table.name));
    for (const [from, to] of relations) expect(names.has(from) && names.has(to), `${from} → ${to}`).toBe(true);
  });

  it("walks the asserted inbound lifecycle in order", () => {
    expect(inboundSteps.map((step) => step.state)).toEqual(["—", "DRAFT", "DRAFT", "DRAFT", "CONFIRMED", "CONFIRMED", "REVERSED"]);
    expect(inboundSteps.find((step) => step.id === "confirm")?.stock).toBe(1);
    expect(inboundSteps.at(-1)?.stock).toBe(0);
    expect(inboundSteps.find((step) => step.id === "price")?.amount).toBe("1000000.00");
  });
});

describe("showcase routes", () => {
  it("has a page for the landing and each of the four experiences", () => {
    expect(existsSync(join(ROOT, "app/showcase/nexus/page.tsx"))).toBe(true);
    expect(showcaseModules.map((module) => module.slug)).toEqual(["operations", "inventory", "dispatch", "digital-twin"]);
    for (const entry of showcaseModules) {
      expect(entry.href).toBe(`${SHOWCASE_BASE}/${entry.slug}`);
      expect(existsSync(join(ROOT, `app/showcase/nexus/${entry.slug}/page.tsx`)), entry.slug).toBe(true);
      expect(existsSync(publicFile(entry.image.src.slice(1))), entry.image.src).toBe(true);
    }
  });

  it("references only images that exist", () => {
    for (const source of sources()) {
      for (const [, src] of source.matchAll(/["`](\/showcase\/nexus\/(?:console|native)\/[a-z0-9-]+\.webp)["`]/g)) {
        expect(existsSync(publicFile(src.slice(1))), src).toBe(true);
      }
    }
  });

  it("does not claim the native renderer runs in the browser", () => {
    const text = sources().join("\n");
    expect(text).not.toMatch(/WebGL|three\.js|<canvas/i);
  });
});
