import { Eye, Target } from "lucide-react";
import { Reveal } from "@/animations/motion";
import { Mascot } from "@/components/illustrations/Mascot";
import { Heading, PageHero, Section, VisitCta } from "@/components/ui/Section";
import { cx, lines } from "@/lib/format";
import { getSettings } from "@/services/server";

export const metadata = { title: "Despre noi", alternates: { canonical: "/despre-noi" } };

export default async function About() {
  const s = await getSettings();
  const photos = [s["about.image1"], s["about.image2"]].filter(Boolean);
  return (
    <>
      <PageHero title="Despre noi" text={s["about.intro"]} mascot="Bear" tone="bg-peach-soft" />
      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          {([["Misiunea noastră", s["about.mission"], Target, "bg-mint-soft"], ["Viziunea noastră", s["about.vision"], Eye, "bg-lavender-soft"]] as const).map(([title, text, Glyph, tone]) => (
            <Reveal key={title} className={cx("rounded-[2.5rem] p-8", tone)}>
              <span className="mb-4 grid size-14 place-items-center rounded-full bg-white"><Glyph className="size-7 text-violet" aria-hidden /></span>
              <h2 className="text-2xl">{title}</h2>
              <p className="mt-3 whitespace-pre-line text-lg text-muted">{text}</p>
            </Reveal>
          ))}
        </div>
      </Section>
      {photos.length > 0 && (
        <Section className="!pt-0">
          <div className="grid gap-6 sm:grid-cols-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {photos.map((src) => <img key={src} src={src} alt="Din viața grădiniței" loading="lazy" className="aspect-[4/3] w-full rounded-[2.5rem] object-cover shadow-soft" />)}
          </div>
        </Section>
      )}
      <Section className="bg-sky-soft">
        <Heading title="Valorile noastre" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lines(s["about.values"]).map((v, i) => (
            <li key={v}>
              <Reveal delay={(i % 3) * 0.08} className="card flex items-center gap-4 p-5">
                <Mascot kind={(["Bee", "Butterfly", "Ladybug", "Bunny", "Bear"] as const)[i % 5]} className="size-16 shrink-0" />
                <h3 className="text-xl">{v}</h3>
              </Reveal>
            </li>
          ))}
        </ul>
      </Section>
      <VisitCta />
    </>
  );
}
