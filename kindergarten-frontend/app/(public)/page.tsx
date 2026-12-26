import { ArrowRight, BookOpen, HandHeart, Heart, ShieldCheck, Sparkles, Trees, Utensils } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/animations/motion";
import { Cloud, Flower, Star, Wave } from "@/components/illustrations/Decor";
import { HeroScene } from "@/components/illustrations/HeroScene";
import { Mascot } from "@/components/illustrations/Mascot";
import { Heading, MoreLink, Section } from "@/components/ui/Section";
import { AnnouncementCard, GalleryCard, GroupCard } from "@/features/public/cards";
import { Carousel } from "@/features/public/Carousel";
import { Timeline } from "@/features/public/Timeline";
import { cx, lines } from "@/lib/format";
import { api, getSettings, siteUrl } from "@/services/server";
import type { AnnouncementCard as Announcement, GalleryCard as Gallery, GroupCard as Group, Paged, Schedule } from "@/types";

export const metadata = { alternates: { canonical: "/" } };

const benefitStyle = [
  { icon: ShieldCheck, tone: "bg-mint" }, { icon: Heart, tone: "bg-pink" }, { icon: BookOpen, tone: "bg-sky" },
  { icon: Utensils, tone: "bg-butter" }, { icon: Trees, tone: "bg-peach" }, { icon: HandHeart, tone: "bg-lavender" },
];

export default async function Home() {
  const [s, groups, galleries, news, schedule] = await Promise.all([
    getSettings(),
    api<Group[]>("groups"),
    api<Paged<Gallery>>("galleries?pageSize=6"),
    api<Paged<Announcement>>("announcements?pageSize=3"),
    api<Schedule | null>("schedules"),
  ]);
  const values = lines(s["about.values"]);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Preschool", name: s["site.name"], url: siteUrl,
    address: s["contact.address"], telephone: s["contact.phone"], email: s["contact.email"],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="relative overflow-hidden bg-gradient-to-b from-butter-soft via-peach-soft to-sky-soft">
        <Cloud className="anim-drift absolute left-[4%] top-6 w-28 text-white" />
        <Cloud className="anim-drift absolute right-[40%] top-24 w-20 text-white/80 [animation-delay:-6s]" />
        <Star className="anim-twinkle absolute left-[44%] top-10 w-7 text-amber-300" />
        <Flower className="absolute bottom-16 left-[2%] w-12 text-pink" />
        <div className="container-page relative grid items-center gap-8 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-16">
          <div className="anim-rise text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 font-extrabold text-violet shadow-soft">
              <Sparkles className="size-4" aria-hidden /> {s["home.hero.subtitle"]}
            </p>
            <h1 className="mt-5 text-4xl leading-[1.1] sm:text-5xl xl:text-6xl">{s["home.hero.title"]}</h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-muted lg:mx-0">{s["home.hero.text"]}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link href="/despre-noi" className="btn-primary text-lg">Descoperă grădinița <ArrowRight className="size-5" aria-hidden /></Link>
              <Link href="/grupe" className="btn-secondary text-lg">Vezi grupele</Link>
            </div>
          </div>
          <HeroScene image={s["home.hero.image"]} />
        </div>
        <Wave className="text-cream" />
      </section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Heading center={false} eyebrow="Despre grădiniță" title="Un loc cald, unde copilăria înflorește" text={s["home.about.text"]} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl bg-mint-soft p-5"><h3 className="text-xl">Misiunea</h3><p className="mt-1 text-muted">{s["about.mission"]}</p></div>
              <div className="rounded-3xl bg-lavender-soft p-5"><h3 className="text-xl">Viziunea</h3><p className="mt-1 text-muted">{s["about.vision"]}</p></div>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Valorile noastre">
              {values.map((v, i) => <li key={v} className={cx("rounded-full px-4 py-1.5 font-extrabold", ["bg-butter", "bg-pink", "bg-sky", "bg-peach", "bg-mint", "bg-lavender"][i % 6])}>{v}</li>)}
            </ul>
            <Link href="/despre-noi" className="btn-secondary mt-8">Aflați mai multe</Link>
          </Reveal>
          <Reveal delay={0.1} className="relative">
            {s["home.about.image"]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={s["home.about.image"]} alt="Din viața grădiniței" loading="lazy" className="aspect-[4/3] w-full rounded-[3rem] object-cover shadow-lift" />
              : (
                <div className="grid aspect-[4/3] grid-cols-2 place-items-center gap-4 rounded-[3rem] bg-gradient-to-br from-mint-soft to-sky-soft p-8">
                  {(["Bee", "Ladybug", "Butterfly", "Bear"] as const).map((k) => <Mascot key={k} kind={k} className="w-4/5" />)}
                </div>
              )}
            <Flower className="absolute -right-3 -top-5 w-16 text-peach" />
          </Reveal>
        </div>
      </Section>

      {groups.length > 0 && (
        <Section className="bg-sky-soft">
          <Heading eyebrow="Grupele noastre" title="Fiecare vârstă are prietenul ei" text="Alegeți grupa și descoperiți ce pregătim pentru copii." />
          <ul className="flex flex-wrap justify-center gap-6">
            {groups.map((g, i) => <li key={g.id} className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]"><Reveal delay={(i % 3) * 0.08} className="h-full"><GroupCard group={g} /></Reveal></li>)}
          </ul>
        </Section>
      )}

      {galleries.items.length > 0 && (
        <Section>
          <Heading eyebrow="Galerie" title="Momente de bucurie" />
          <Carousel slides={galleries.items.map((g) => ({ key: g.id, node: <GalleryCard gallery={g} /> }))} />
          <MoreLink href="/galerie">Vezi toate galeriile</MoreLink>
        </Section>
      )}

      {news.items.length > 0 && (
        <Section className="bg-butter-soft">
          <Heading eyebrow="Anunțuri" title="Noutăți pentru părinți" />
          <ul className="grid gap-6 md:grid-cols-3">
            {news.items.map((a, i) => <li key={a.id}><Reveal delay={i * 0.08} className="h-full"><AnnouncementCard item={a} /></Reveal></li>)}
          </ul>
          <MoreLink href="/noutati">Toate noutățile</MoreLink>
        </Section>
      )}

      {schedule && schedule.activities.length > 0 && (
        <Section>
          <Heading eyebrow="Programul zilei" title="O zi plină, în ritmul copiilor" />
          <Timeline activities={schedule.activities.slice(0, 4)} />
          <MoreLink href="/program-zilnic">Vezi programul complet</MoreLink>
        </Section>
      )}

      <Section className="bg-mint-soft">
        <Heading eyebrow="De ce noi" title="Valori și beneficii" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lines(s["home.benefits"]).map((line, i) => {
            const [title, text] = line.split("|").map((x) => x.trim());
            const { icon: Glyph, tone } = benefitStyle[i % benefitStyle.length];
            return (
              <li key={line}>
                <Reveal delay={(i % 3) * 0.08} className="card h-full p-6">
                  <span className={cx("mb-4 grid size-14 place-items-center rounded-[40%_60%_55%_45%]", tone)}><Glyph className="size-7" aria-hidden /></span>
                  <h3 className="text-xl">{title}</h3>
                  {text && <p className="mt-2 text-muted">{text}</p>}
                </Reveal>
              </li>
            );
          })}
        </ul>
        <div className="mt-12 text-center">
          <h2 className="text-2xl">Veniți să ne cunoașteți</h2>
          <Link href="/contact" className="btn-primary mt-4">Programați o vizită</Link>
        </div>
      </Section>
    </>
  );
}
