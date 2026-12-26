import { BookOpen, HandHeart, Heart, ShieldCheck, Trees, Utensils } from "lucide-react";
import Link from "next/link";
import { Heading, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { AnnouncementList, GalleryCard, GroupSteps } from "@/features/public/cards";
import { Carousel } from "@/features/public/Carousel";
import { DayStory } from "@/features/public/DayStory";
import { Facts, Hero } from "@/features/public/Hero";
import { ages, dayOf, lines, monthOf } from "@/lib/format";
import { api, getSettings, siteUrl } from "@/services/server";
import type { AnnouncementCard as Announcement, EventItem, GalleryCard as Gallery, GroupCard as Group, Paged, Schedule } from "@/types";

export const metadata = { alternates: { canonical: "/" } };

const benefitIcons = [ShieldCheck, Heart, BookOpen, Utensils, Trees, HandHeart];

export default async function Home() {
  const [s, groups, galleries, news, schedule, events] = await Promise.all([
    getSettings(),
    api<Group[]>("groups"),
    api<Paged<Gallery>>("galleries?pageSize=6"),
    api<Paged<Announcement>>("announcements?pageSize=3"),
    api<Schedule | null>("schedules"),
    api<EventItem[]>(`events?from=${new Date().toISOString()}`),
  ]);
  const facts = [
    groups.length > 0 && { label: "Vârste", value: ages(Math.min(...groups.map((g) => g.ageFromYears)), Math.max(...groups.map((g) => g.ageToYears))), href: "/grupe" },
    s["contact.hours"] && { label: "Program", value: s["contact.hours"] },
    s["contact.address"] && { label: "Adresă", value: s["contact.address"], href: "/contact" },
    events[0] && { label: "Următorul eveniment", value: `${dayOf(events[0].startsAt)} ${monthOf(events[0].startsAt)}, ${events[0].title}`, href: "/evenimente" },
  ].filter((f) => !!f);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Preschool", name: s["site.name"], url: siteUrl,
    address: s["contact.address"], telephone: s["contact.phone"], email: s["contact.email"],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <Hero welcome={s["home.hero.subtitle"]} title={s["home.hero.title"]} text={s["home.hero.text"]} image={s["home.hero.image"]} />
      <Facts items={facts} />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <div>
            <h2 className="text-3xl leading-[1.15] sm:text-[2.75rem]">{s["home.about.text"]}</h2>
            <Link href="/despre-noi" className="btn-secondary mt-8">Despre noi</Link>
          </div>
          {s["home.about.image"]
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={s["home.about.image"]} alt="Din viața grădiniței" loading="lazy" className="aspect-[4/3] w-full rounded-[1.25rem] object-cover" />
            : (
              <dl className="space-y-6 text-lg">
                {[["Misiunea", s["about.mission"]], ["Viziunea", s["about.vision"]]].map(([term, text]) => (
                  <div key={term} className="border-t-2 border-ink pt-4"><dt className="font-display text-2xl font-bold">{term}</dt><dd className="mt-1.5 text-muted">{text}</dd></div>
                ))}
              </dl>
            )}
        </div>
      </Section>

      {s["home.video"] && (
        <Section className="!pt-0">
          <Heading title="Faceți cunoștință cu noi" />
          {/* "#t" makes iPhones show the first picture instead of a blank box. */}
          <video controls playsInline preload="metadata" src={`${s["home.video"]}#t=0.001`} aria-label="Film de prezentare a grădiniței" className="aspect-video w-full rounded-[1.25rem] bg-ink" />
        </Section>
      )}

      {groups.length > 0 && (
        <section className="overflow-hidden bg-sky-soft pt-14 sm:pt-20">
          <div className="container-page max-lg:pb-14">
            <Heading title="Cresc cu fiecare grupă" text="Fiecare vârstă are personajul ei, ritmul ei și activitățile potrivite." href="/grupe" link="Toate grupele" />
            <GroupSteps groups={groups} />
          </div>
          <div aria-hidden className="shelf max-lg:hidden" />
        </section>
      )}

      {schedule && schedule.activities.length > 0 && (
        <Section className="bg-brand text-white">
          <Heading title="O zi la grădiniță" text="De la primul „bună dimineața” până la ultimul joc." href="/program-zilnic" link="Programul complet" />
          <DayStory activities={schedule.activities} />
        </Section>
      )}

      <Section>
          <Heading title="Pe ce vă puteți baza" />
          <ul className="grid gap-x-10 border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-3">
            {lines(s["home.benefits"]).map((line, i) => {
              const [title, text] = line.split("|").map((x) => x.trim());
              const Glyph = benefitIcons[i % benefitIcons.length];
              return (
                <li key={line} className="flex gap-4 border-b border-ink/15 py-5 sm:py-7">
                  <Glyph className="mt-0.5 size-7 shrink-0 text-brand" aria-hidden />
                  <div><h3 className="text-2xl leading-tight">{title}</h3>{text && <p className="mt-1.5 text-lg text-muted">{text}</p>}</div>
                </li>
              );
            })}
          </ul>
      </Section>

      {galleries.items.length > 0 && (
        <Section className="bg-mint-soft">
          <Heading title="Din albumele noastre" href="/galerie" link="Toate galeriile" />
          <Carousel label="Albume recente" slides={galleries.items.map((g) => ({ key: g.id, node: <GalleryCard gallery={g} /> }))} />
        </Section>
      )}

      {news.items.length > 0 && (
        <Section className="!pt-0">
          <Heading title="Noutăți pentru părinți" href="/noutati" link="Toate noutățile" />
          <AnnouncementList items={news.items} />
        </Section>
      )}

      <VisitCta />
    </>
  );
}
