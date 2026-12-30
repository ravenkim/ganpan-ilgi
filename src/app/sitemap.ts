import type { MetadataRoute } from "next";
import { QUESTIONS } from "@/lib/questions";
import { SITE } from "@/lib/site";
import { tryWeek } from "@/lib/week";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await tryWeek();
  const paths = ["", "/p", "/ai", ...QUESTIONS.map((q) => `/q/${q.slug}`), ...(data?.products ?? []).map((p) => `/p/${encodeURIComponent(p.slug)}`)];
  return paths.map((path) => ({ url: SITE + path, lastModified: data?.week, changeFrequency: "weekly" }));
}
