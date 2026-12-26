import { ArrowRight, BookOpen, HandHeart, Heart, ShieldCheck, Trees, Utensils } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/animations/motion";
import { Mascot } from "@/components/illustrations/Mascot";
import { Heading, MoreLink, Section } from "@/components/ui/Section";
import { AnnouncementCard, GalleryCard, GroupCard } from "@/features/public/cards";
import { Carousel } from "@/features/public/Carousel";
import { DayStory } from "@/features/public/DayStory";
import { Hero, Marquee } from "@/features/public/Hero";
import { ages, cx, dayOf, lines, monthOf } from "@/lib/format";
import { api, getSettings, siteUrl } from "@/services/server";
import type { AnnouncementCard as Announcement, EventItem, GalleryCard as Gallery, GroupCard as Group, Paged, Schedule } from "@/types";

export const metadata = { alternates: { canonical: "/" } };

const benefitStyle = [
  { icon: ShieldCheck, tone: "bg-mint" }, { icon: Heart, tone: "bg-pink" }, { icon: BookOpen, tone: "bg-sky" },
  { icon: Utensils, tone: "bg-butter" }, { icon: Trees, tone: "bg-peach" }, { icon: HandHeart, tone: "bg-lavender" },
];

export default async function Home() {
  const [s, groups, galleries, news, schedule, events] = await Promise.all([
    getSettings(),
    api<Group[]>("groups"),
    api<Paged<Gallery>>("galleries?pageSize=6"),
    api<Paged<Announcement>>("announcements?pageSize=3"),
    api<Schedule | null>("schedules"),
    api<EventItem[]>(`events?from=${new Date().toISOString()}`),
  ]);
  const values = lines(s["about.values"]);
  const stats = [
    [groups.length, "grupe", "bg-sky"], [schedule?.activities.length ?? 0, "momente într-o zi", "bg-pink"], [values.length, "valori care ne ghidează", "bg-butter"],
  ] as const;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Preschool", name: s["site.name"], url: siteUrl,
    address: s["contact.address"], telephone: s["contact.phone"], email: s["contact.email"],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <Hero eyebrow={s["home.hero.subtitle"]} title={s["home.hero.title"]} text={s["home.hero.text"]} image={s["home.hero.image"]}
        ages={groups.length ? ages(Math.min(...groups.map((g) => g.ageFromYears)), Math.max(...groups.map((g) => g.ageToYears))) : null}
        event={events[0] ? { title: events[0].title, date: `${dayOf(events[0].startsAt)} ${monthOf(events[0].startsAt)}` } : null} />
      <Marquee items={values} />

      {schedule && schedule.activities.length > 0 && (
        <Section className="!pt-20">
          <Heading eyebrow="Programul zilei" title="O zi la grădiniță" text="Priviți cum trece o zi, de la primul „bună dimineața” până la ultimul joc." />
          <Reveal><DayStory activities={schedule.activities} /></Reveal>
          <MoreLink href="/program-zilnic">Vezi programul complet</MoreLink>
        </Section>
      )}

      {s["home.video"] && (
        <Section className="!pt-0">
          <Heading eyebrow="Film de prezentare" title="Haideți într-o vizită" />
          <Reveal><video controls playsInline preload="metadata" src={s["home.video"]} aria-label="Film de prezentare a grădiniței"
            className="aspect-video w-full rounded-[2.5rem] bg-ink shadow-lift" /></Reveal>
        </Section>
      )}

      <Section>
        <Heading eyebrow="Despre grădiniță" title="Un loc cald, unde copilăria înflorește" />
        <div className="grid gap-5 md:grid-cols-6">
          <Reveal className="relative overflow-hidden rounded-[2.5rem] bg-ink p-8 text-white md:col-span-4 sm:p-10">
            <div aria-hidden className="anim-blob absolute -right-16 -top-20 size-72 bg-violet opacity-70 blur-2xl" />
            <p className="relative max-w-lg font-display text-2xl font-extrabold leading-snug sm:text-3xl">{s["home.about.text"]}</p>
            <Link href="/despre-noi" className="btn-secondary relative mt-8">Aflați mai multe <ArrowRight className="size-4" aria-hidden /></Link>
          </Reveal>
          <Reveal delay={0.08} className="relative min-h-64 overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-butter to-peach md:col-span-2">
            {s["home.about.image"]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={s["home.about.image"]} alt="Din viața grădiniței" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              : <div className="grid h-full grid-cols-2 place-items-center p-5">{(["Bee", "Ladybug", "Butterfly", "Bear"] as const).map((k) => <Mascot key={k} kind={k} className="w-full max-w-28" />)}</div>}
          </Reveal>
          <Reveal className="rounded-[2.5rem] bg-mint p-8 md:col-span-3"><h3 className="text-2xl">Misiunea</h3><p className="mt-2 text-lg">{s["about.mission"]}</p></Reveal>
          <Reveal delay={0.08} className="rounded-[2.5rem] bg-lavender p-8 md:col-span-3"><h3 className="text-2xl">Viziunea</h3><p className="mt-2 text-lg">{s["about.vision"]}</p></Reveal>
          {stats.map(([value, label, tone], i) => (
            <Reveal key={label} delay={i * 0.08} className={cx("rounded-[2.5rem] p-8 text-center md:col-span-2", tone)}>
              <p className="font-display text-6xl font-extrabold">{value}</p>
              <p className="mt-1 font-bold">{label}</p>
            </Reveal>
          ))}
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
      </Section>

      <Section>
        <Reveal className="relative overflow-hidden rounded-[3rem] bg-gradient-to-br from-violet via-[#7a4fb5] to-[#b0447f] px-6 py-14 text-center text-white sm:py-20">
          <div aria-hidden className="anim-blob absolute -left-20 -top-24 size-80 bg-white/15" />
          <div aria-hidden className="anim-blob absolute -bottom-28 -right-16 size-96 bg-butter/25 [animation-delay:-6s]" />
          <Mascot kind="Bee" className="anim-bob absolute left-[6%] top-8 hidden w-28 md:block" />
          <Mascot kind="Bunny" className="anim-bob absolute bottom-6 right-[7%] hidden w-28 [animation-delay:-2s] md:block" />
          <h2 className="relative text-4xl sm:text-5xl">Veniți să ne cunoașteți</h2>
          <p className="relative mx-auto mt-4 max-w-md text-lg">O vizită spune mai mult decât orice pagină.</p>
          <Link href="/contact" className="btn-secondary relative mt-8 !px-8 !py-3.5 text-lg">Programați o vizită</Link>
        </Reveal>
      </Section>
    </>
  );
}
