import type { MetadataRoute } from "next";
import { REGIONS } from "@/lib/regions";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...REGIONS.map((r) => `/${r.slug}`)].map((path) => ({ url: SITE + path, changeFrequency: "weekly" }));
}
