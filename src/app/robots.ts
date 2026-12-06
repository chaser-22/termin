import type { MetadataRoute } from "next";
import { appOrigin } from "@/lib/server/url";

// Public pages may be indexed; owner, client-private and sign-in pages never.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await appOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/auth/", "/booking/", "/p/", "/login", "/start", "/admin", "/invoice/"] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
