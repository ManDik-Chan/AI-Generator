import "server-only";

import { readBoundedText } from "@/features/demos/runtime/http";
import { matchesRegistryOrigin } from "@/features/registry/http-origin";

import { nexusLocalConnectSources } from "./local";

const consolePages = /^(?:overview|tasks(?:\/[\w.-]+)?|inventory|warehouses|products|stock-records|agent|simulation|statistics|evidence)$/;
const asset = /^assets\/[\w.-]+\.(?:js|css|woff2?|svg|png|ico)$/;
const apiMethods: Partial<Record<string, RegExp>> = {
  GET: /^(?:health|auth\/me|inventory|locations|scene|(?:warehouses|products|stock-records|tasks)(?:\/[\w-]+)?|statistics\/(?:overview|inbound-values|warehouse-values(?:\/[\w-]+)?)|agent\/runs\/[\w-]+(?:\/trace)?)$/,
  POST: /^(?:auth\/(?:login|logout)|warehouses|locations|products|stock-records(?:\/[\w-]+\/(?:confirm|reverse))?|route-preview|tasks(?:\/[\w-]+\/(?:approve|cancel|start|progress|complete|fail))?|agent\/runs(?:\/[\w-]+\/follow-up)?)$/,
  PATCH: /^(?:warehouses|products|stock-records)\/[\w-]+$/,
  DELETE: /^(?:warehouses|products|stock-records)\/[\w-]+$/,
};
const requestHeaders = ["accept", "accept-language", "authorization", "content-type", "if-match", "idempotency-key", "x-request-id"];
const responseHeaders = ["content-type", "content-disposition", "etag", "retry-after", "www-authenticate", "x-request-id", "allow"];
const consolePolicy = (connect: string) => [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
  `connect-src ${connect}`, "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'",
  "form-action 'none'", "frame-src 'none'", "frame-ancestors 'self'",
].join("; ");

const baseHeaders = {
  "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "no-referrer",
};

/** Gateway mode: the console and its API share the AIG origin. */
export const nexusHeaders = { ...baseHeaders, "Content-Security-Policy": consolePolicy("'self'") };
/** Direct mode: the hosted console may additionally reach only the fixed local NEXUS backend. */
export const nexusDirectHeaders = {
  ...baseHeaders, "Content-Security-Policy": consolePolicy(["'self'", ...nexusLocalConnectSources].join(" ")),
};

/** The optional server gateway is used only when an operator configured an upstream; otherwise local direct mode. */
export function nexusGatewayConfigured() {
  return Boolean(process.env.NEXUS_UPSTREAM_ORIGIN?.trim());
}

export function nexusUpstream() {
  const configured = process.env.NEXUS_UPSTREAM_ORIGIN;
  if (!configured) return null;
  try {
    const origin = new URL(configured);
    if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;
    if (origin.protocol === "https:") return origin;
    if (!process.env.VERCEL && origin.protocol === "http:" && ["127.0.0.1", "[::1]", "localhost"].includes(origin.hostname)) return origin;
  } catch {
    // Invalid or missing operator configuration makes the workbench unavailable.
  }
  return null;
}

export function nexusTarget(parts: string[], method: string) {
  if (parts.some(part => part === "." || part === "..")) return null;
  const path = parts.join("/");
  if (parts.some(part => !/^[\w.-]+$/.test(part))) return null;
  const read = method === "GET" || method === "HEAD";
  if (path.startsWith("api/v1/") && apiMethods[read ? "GET" : method]?.test(path.slice("api/v1/".length))) return { path, api: true };
  if (read && (consolePages.test(path) || asset.test(path))) return { path, api: false };
  return null;
}

export function nexusConnectionError(status: number, message: string, api: boolean) {
  if (api) return Response.json({ error: { code: "NEXUS_INGRESS_UNAVAILABLE", message } }, { status, headers: nexusHeaders });
  return new Response(message, { status, headers: { ...nexusHeaders, "Content-Type": "text/plain; charset=utf-8" } });
}

export async function forwardNexus(request: Request, target: NonNullable<ReturnType<typeof nexusTarget>>, origin: URL) {
  const read = request.method === "GET" || request.method === "HEAD";
  const originHeader = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!read && (!target.api || !originHeader || !matchesRegistryOrigin(originHeader, new URL(request.url))
    || (fetchSite !== null && fetchSite !== "same-origin" && fetchSite !== "none"))) {
    return nexusConnectionError(403, "请求来源无效。", target.api);
  }
  const url = new URL("/nexus/" + target.path, origin);
  url.search = new URL(request.url).search;
  const headers = new Headers();
  for (const name of target.api ? requestHeaders : ["accept", "accept-language"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  let body: string | undefined;
  if (!read && request.body) {
    try {
      body = await readBoundedText(request, 64 * 1024);
    } catch {
      return nexusConnectionError(413, "请求正文无法读取或超过 64 KiB。", target.api);
    }
  }
  try {
    const agentTimeout = process.env.VERCEL ? 285_000 : 330_000;
    const upstream = await fetch(url, {
      method: request.method, headers, body, cache: "no-store", redirect: "manual",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(target.path.startsWith("api/v1/agent/") ? agentTimeout : 15_000)]),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      await upstream.body?.cancel();
      return nexusConnectionError(502, "NEXUS 服务返回了意外的重定向。", target.api);
    }
    const resultHeaders = new Headers(nexusHeaders);
    for (const name of responseHeaders) {
      const value = upstream.headers.get(name);
      if (value !== null) resultHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: resultHeaders });
  } catch {
    return nexusConnectionError(503, "NEXUS 运行环境暂时不可达，请稍后重试。", target.api);
  }
}
