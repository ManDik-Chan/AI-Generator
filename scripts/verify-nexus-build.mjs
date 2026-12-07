import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const root = process.cwd();
const publicDirs = [join(root, "public"), join(root, ".next/static")];
const privateAssets = join(root, "features/nexus-showcase/assets");
const privateDocuments = join(root, "features/nexus-live/evidence");

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const images = files(privateAssets);
assert.equal(images.length, 43, "Expected the preserved set of 43 showcase images");
const documents = files(privateDocuments);
const privateHashes = new Set([...images, ...documents].map((file) => digest(readFileSync(file))));
const markers = [
  "/showcase/nexus/", "/projects/nexus", "/nexus/api/v1/health", "Nexus.exe", "NEXUS 项目",
  "Warehouse Operations", "SSM Inventory Service", "Intelligent Dispatch Agent", "OpenGL Warehouse Digital Twin",
  "SKU-HIGH-QA", "warehouse-demo", "qwen2-7b-instruct-q4_k_m.gguf", "verify_requested_fields",
  "stockOrCapacity-3", "留出 24 题", "原 60 题", "d38d028", "ffd1d54", "TASK-b7f61a04", "fd26a4db",
  ...images.map((file) => basename(file)),
  "/showcase/nexus/docs/", "SSM 库存业务", "NEXUS 实时工作台", "四科答辩", "从自然语言到可核验路线", "从商品检索到仓储调拨", "CatalogService.confirmInbound",
];
const violations = [];
const buildFiles = publicDirs.flatMap(files);
assert(buildFiles.some((file) => file.endsWith(".js")), "Run pnpm build before checking public output");
for (const file of buildFiles) {
  const name = relative(root, file).replaceAll("\\", "/");
  const bytes = readFileSync(file);
  if (name.endsWith(".map") && name.startsWith(".next/static/")) {
    violations.push(name + " exposes a production source map");
  }
  if (privateHashes.has(digest(bytes))) {
    violations.push(name + " contains a private asset");
  }
  if (!/\.(?:js|css|json|html|map|txt|svg|xml)$/.test(name)) continue;
  const text = bytes.toString("utf8")
    .replace(/\\u([0-9a-f]{4})/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/\\x([0-9a-f]{2})/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replaceAll("\\/", "/");
  if (markers.some((marker) => text.includes(marker))) {
    violations.push(name + " contains a private showcase marker");
  }
}
assert.deepEqual(violations, []);
const trace = JSON.parse(readFileSync(join(root, ".next/server/app/showcase/nexus/[collection]/[file]/route.js.nft.json"), "utf8"));
const tracedFiles = trace.files.map((file) => file.replaceAll("\\", "/"));
assert.equal(tracedFiles.filter((file) => file.includes("nexus-showcase/assets") && file.endsWith(".webp")).length, images.length);
assert.equal(tracedFiles.filter((file) => file.includes("nexus-live/evidence/")).length, documents.length);
console.log("Verified " + buildFiles.length + " public files, " + images.length + " private images and " + documents.length + " private documents.");
