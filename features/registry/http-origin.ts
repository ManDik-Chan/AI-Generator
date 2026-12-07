import "server-only";

export function matchesRegistryOrigin(origin: string, url: URL): boolean {
  if (origin === url.origin) return true;

  // Next.js may use an internal host in request.url when a proxy serves the
  // site. Use the configured public origin without trusting forwarded headers.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl || !URL.canParse(siteUrl)) return false;
  const site = new URL(siteUrl);
  return (site.protocol === "https:" || site.protocol === "http:") && origin === site.origin;
}
