import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/labels";
import { allCases } from "@/lib/snapshots";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: SITE_URL }, { url: `${SITE_URL}/passport` }, ...(await allCases()).map((c) => ({ url: `${SITE_URL}/autopsy/${c.id}`, lastModified: c.currWeek }))];
}
