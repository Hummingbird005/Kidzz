import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeroScene } from "@/components/illustrations/HeroScene";

export function Hero({ welcome, title, text, image }: { welcome: string; title: string; text: string; image?: string }) {
  return (
    <section className="overflow-hidden bg-butter">
      <div className="container-page grid items-end gap-x-10 gap-y-10 pt-10 lg:min-h-[min(42rem,calc(100dvh-13rem))] lg:grid-cols-[1fr_1.2fr] lg:pt-14">
        <div className="self-center lg:pb-14">
          <p className="text-lg font-semibold">{welcome}</p>
          <h1 className="mt-3 text-[2.75rem] sm:text-6xl xl:text-[4.25rem]">{title}</h1>
          <p className="mt-5 max-w-lg text-lg sm:text-xl">{text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary !px-7 text-lg">Programați o vizită <ArrowRight className="size-5" aria-hidden /></Link>
            <Link href="/grupe" className="btn-secondary !px-7 text-lg">Vedeți grupele</Link>
          </div>
        </div>
        <HeroScene image={image} />
      </div>
      <div aria-hidden className="h-9 bg-[#f3bf3c] sm:h-12" />
    </section>
  );
}

/** What parents look for first, straight under the picture. */
export function Facts({ items }: { items: { label: string; value: ReactNode; href?: string }[] }) {
  return (
    <section aria-label="Informații rapide" className="border-b border-ink/12">
      <dl className="container-page grid sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ label, value, href }) => (
          <div key={label} className="border-ink/12 py-5 max-sm:not-first:border-t lg:py-7 lg:pr-6 lg:not-first:border-l lg:not-first:pl-6">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-0.5 font-display text-xl font-semibold leading-snug">{href ? <Link href={href} className="hover:underline">{value}</Link> : value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
