import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicFooter } from "@/layouts/PublicFooter";
import { PublicHeader } from "@/layouts/PublicHeader";
import { getSettings } from "@/services/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s["site.name"]} – ${s["site.tagline"]}`, template: `%s | ${s["site.name"]}` },
    description: s["home.hero.text"],
    openGraph: { siteName: s["site.name"], locale: "ro_RO", type: "website", images: s["home.hero.image"] || undefined },
  };
}

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a href="#continut" className="btn-primary sr-only !fixed left-3 top-3 z-50 focus:not-sr-only">Sari la conținut</a>
      <PublicHeader name={settings["site.name"]} logo={settings["site.logo"]} />
      {/* A full screen is reserved so the footer does not jump while a page streams in. */}
      <main id="continut" className="min-h-dvh">{children}</main>
      <PublicFooter settings={settings} />
    </>
  );
}
