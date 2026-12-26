import type { CSSProperties } from "react";
import { Heading, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { cx, lines } from "@/lib/format";
import { getSettings } from "@/services/server";

export const metadata = { title: "Despre noi", alternates: { canonical: "/despre-noi" } };

const paints = ["butter", "mint", "pink", "sky", "peach", "lavender"];

export default async function About() {
  const s = await getSettings();
  const values = lines(s["about.values"]);
  const oneRow = values.length <= 6;
  const photos = [s["about.image1"], s["about.image2"]].filter(Boolean);
  return (
    <>
      <PageHero title="Despre noi" text={s["about.intro"]} mascot="Bear" tone="bg-peach" />
      <Section>
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          {[["Misiunea noastră", s["about.mission"]], ["Viziunea noastră", s["about.vision"]]].map(([title, text]) => (
            <div key={title} className="border-t-2 border-ink pt-5">
              <h2 className="text-3xl">{title}</h2>
              <p className="mt-4 whitespace-pre-line text-xl leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </Section>
      {photos.length > 0 && (
        <Section className="!pt-0">
          <div className="grid gap-6 sm:grid-cols-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos.map((src) => <img key={src} src={src} alt="Din viața grădiniței" loading="lazy" className="aspect-[4/3] w-full rounded-[1.25rem] object-cover" />)}
          </div>
        </Section>
      )}
      <section className="bg-sky-soft pt-14 sm:pt-20">
        <div className="container-page"><Heading title="Valorile noastre" /></div>
        {/* Alphabet blocks, each showing the first letter of its value. Every item carries its piece of shelf, so rows can wrap;
            on wide screens up to six stand in one row, lined up with the page, on a single shelf. */}
        <ul className={cx("grid grid-cols-2 sm:grid-cols-3", oneRow ? "mx-auto max-w-7xl lg:flex lg:justify-between lg:px-8" : "lg:grid-cols-4")}>
          {values.map((v, i) => (
            <li key={v} className={cx("flex flex-col items-center justify-end pt-6", oneRow && "lg:items-start")}>
              <h3 className="mb-4 px-2 text-center text-xl sm:text-2xl lg:px-0">{v}</h3>
              <span aria-hidden className="toy-block mr-[9px] grid size-24 place-items-center rounded-lg font-display text-6xl font-bold sm:size-32 sm:text-7xl" style={{ "--c": `var(--color-${paints[i % paints.length]})` } as CSSProperties}>{v.charAt(0).toUpperCase()}</span>
              <span aria-hidden className={cx("shelf block w-full", oneRow && "lg:hidden")} />
            </li>
          ))}
        </ul>
        {oneRow && <div aria-hidden className="shelf max-lg:hidden" />}
      </section>
      <VisitCta />
    </>
  );
}
