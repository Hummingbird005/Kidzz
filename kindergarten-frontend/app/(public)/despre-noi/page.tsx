import { Mascot } from "@/components/illustrations/Mascot";
import { Heading, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { lines } from "@/lib/format";
import { getSettings } from "@/services/server";

export const metadata = { title: "Despre noi", alternates: { canonical: "/despre-noi" } };

export default async function About() {
  const s = await getSettings();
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
      <section className="bg-brand py-14 text-white sm:py-20">
        <div className="container-page">
          <Heading title="Valorile noastre" />
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {lines(s["about.values"]).map((v, i) => (
              <li key={v} className="flex items-center gap-5 border-t border-white/30 py-5">
                <Mascot kind={(["Bee", "Butterfly", "Ladybug", "Bunny", "Bear"] as const)[i % 5]} className="size-16 shrink-0" />
                <h3 className="text-2xl">{v}</h3>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <VisitCta />
    </>
  );
}
