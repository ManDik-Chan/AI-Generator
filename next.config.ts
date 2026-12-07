import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./lib/security/headers";
import { nexusLocalConnectSources } from "./features/nexus-live/local";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: { "/showcase/nexus/\\[collection\\]/\\[file\\]": ["./features/nexus-showcase/assets/**/*", "./features/nexus-live/evidence/*"], "/nexus/\\[...resource\\]": ["./features/nexus-live/console/files/**/*"] },
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  reactStrictMode: true,
  // Always render <title>, canonical and Open Graph tags inside <head>. Next streams async
  // metadata into <body> for user agents outside its built-in bot list (WeChat, Googlebot,
  // unknown link-preview fetchers); every generateMetadata here is synchronous data, so
  // blocking costs nothing.
  htmlLimitedBots: /.*/,
  async headers() {
    const headers = buildSecurityHeaders(process.env.NEXT_PUBLIC_SUPABASE_URL);
    // NEXUS pages embed the same-origin console and reach the viewer's local NEXUS backend directly.
    const nexusReportOnly = headers
      .filter(({ key }) => key === "Content-Security-Policy-Report-Only")
      .map(({ key, value }) => ({ key, value: value.replace("connect-src 'self'", ["connect-src 'self'", ...nexusLocalConnectSources].join(" ")) }));
    const nexusProjectHeaders = nexusReportOnly.map(({ key, value }) => ({ key, value: value.replace("frame-src 'none'", "frame-src 'self'") }));
    return [
      { source: "/:path*", headers },
      { source: "/projects/nexus", headers: nexusProjectHeaders },
      { source: "/projects/nexus/defense/:course", headers: nexusProjectHeaders },
      { source: "/nexus/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, ...nexusReportOnly] },
    ];
  },
};

export default nextConfig;
