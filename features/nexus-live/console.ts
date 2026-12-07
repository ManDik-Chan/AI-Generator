import "server-only";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import manifest from "./console/manifest.json";
import { nexusDirectHeaders } from "./connection";

const root = join(process.cwd(), "features/nexus-live/console/files");
const files = new Map(manifest.files.map(file => [file.path, file.sha256]));
const types: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
  woff2: "font/woff2", woff: "font/woff", svg: "image/svg+xml", png: "image/png", ico: "image/x-icon",
};
const verified = new Map<string, Uint8Array<ArrayBuffer>>();

/** The vendored file a console target resolves to: hashed assets as named, every console page to index.html. */
export function nexusConsoleFile(target: string) {
  const path = target.startsWith("assets/") ? target : "index.html";
  return files.has(path) ? path : null;
}

async function load(path: string) {
  const cached = verified.get(path);
  if (cached) return cached;
  const bytes = new Uint8Array(await readFile(join(root, path))) as Uint8Array<ArrayBuffer>;
  // A file that no longer matches the recorded build is never served.
  if (createHash("sha256").update(bytes).digest("hex") !== files.get(path)) throw new Error(`NEXUS console file ${path} does not match its manifest.`);
  verified.set(path, bytes);
  return bytes;
}

export async function serveNexusConsole(target: string, method: string) {
  const path = nexusConsoleFile(target);
  if (!path) return new Response(null, { status: 404, headers: nexusDirectHeaders });
  const bytes = await load(path);
  const headers = { ...nexusDirectHeaders, "Content-Type": types[path.slice(path.lastIndexOf(".") + 1)] ?? "application/octet-stream" };
  // Content-hashed assets never change; the page itself is always revalidated through AIG access checks.
  if (path !== "index.html") headers["Cache-Control"] = "private, max-age=86400, immutable";
  return new Response(method === "HEAD" ? null : bytes, { headers: { ...headers, "Content-Length": String(bytes.byteLength) } });
}
