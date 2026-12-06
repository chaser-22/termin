import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { businesses } from "@/db/schema";
import { db } from "@/lib/server/db";
import { appOrigin } from "@/lib/server/url";
import { VERTICALS } from "@/lib/verticals";

// The homepage, the industry pages, and every business's booking page, so
// people searching for a salon can land straight on its bookings.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await appOrigin();
  const rows = await (await db()).select({ slug: businesses.slug, createdAt: businesses.createdAt }).from(businesses).where(eq(businesses.draft, false));
  return [
    { url: `${origin}/`, changeFrequency: "weekly", priority: 1 },
    ...VERTICALS.map((v) => ({ url: `${origin}/za/${v.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${origin}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...rows.map((b) => ({ url: `${origin}/${b.slug}`, lastModified: b.createdAt, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
