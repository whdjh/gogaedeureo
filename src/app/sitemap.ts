import type { MetadataRoute } from "next";
import { getGenRankData } from "@/lib/genrank-data";
import { CURATED_PRODUCTS } from "@/lib/products";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gogaedeureo-pi.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const data = getGenRankData();
  const now = new Date(data.fetchedAt || Date.now());

  const questionEntries: MetadataRoute.Sitemap = data.questions.map((q) => ({
    url: `${SITE_URL}/q/${q.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const productEntries: MetadataRoute.Sitemap = CURATED_PRODUCTS.map((p) => ({
    url: `${SITE_URL}/item/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...questionEntries,
    ...productEntries,
  ];
}
