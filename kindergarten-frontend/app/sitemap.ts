import type { MetadataRoute } from "next";
import { nav } from "@/layouts/nav";
import { api, siteUrl } from "@/services/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await api<{ path: string; updatedAt: string | null }[]>("sitemap");
  return [
    ...[...nav.map((n) => n.href), "/contact", "/politica-de-confidentialitate", "/politica-cookies"].map((path) => ({ url: `${siteUrl}${path}` })),
    ...entries.map((e) => ({ url: `${siteUrl}${e.path}`, lastModified: e.updatedAt ?? undefined })),
  ];
}
