import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/labels";
import { allCases, brandPages, index } from "@/lib/snapshots";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ questions }, brands] = await Promise.all([index(), brandPages()]);
  const at = (path: string) => ({ url: `${SITE_URL}/${path}` });
  return [{ url: SITE_URL }, { url: `${SITE_URL}/passport` }, ...[...new Set(questions.map((q) => q.categoryKey))].map((k) => at(`category/${k}`)), ...questions.map((q) => at(`question/${q.slug}`)), ...brands.map((b) => at(`brand/${b.key}`)),
    ...(await allCases()).map((c) => ({ url: `${SITE_URL}/autopsy/${c.id}`, lastModified: c.currWeek }))];
}
