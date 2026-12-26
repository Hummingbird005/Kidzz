import { EmptyState, Heading, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { Calendar } from "@/features/public/Calendar";
import { EventCard } from "@/features/public/cards";
import { api, siteUrl } from "@/services/server";
import type { EventItem } from "@/types";

export const metadata = { title: "Activități și evenimente", description: "Calendarul evenimentelor grădiniței.", alternates: { canonical: "/evenimente" } };

export default async function Events() {
  const events = await api<EventItem[]>("events");
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(now);
  const upcoming = events.filter((e) => new Date(e.endsAt ?? e.startsAt) >= now);
  const past = events.filter((e) => new Date(e.endsAt ?? e.startsAt) < now).reverse().slice(0, 10);
  const jsonLd = upcoming.map((e) => ({
    "@context": "https://schema.org", "@type": "Event", name: e.title, startDate: e.startsAt, endDate: e.endsAt ?? undefined,
    location: { "@type": "Place", name: e.location }, description: e.description, url: `${siteUrl}/evenimente#${e.slug}`,
  }));
  const list = (items: EventItem[]) => <ul className="border-t-2 border-ink">{items.map((e) => <li key={e.id} id={e.slug} className="scroll-mt-24"><EventCard event={e} /></li>)}</ul>;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero title="Activități și evenimente" text="Serbări, ateliere și zile speciale." mascot="Bunny" tone="bg-mint" />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:items-start lg:gap-16">
          <div>
            <Heading title="Urmează" />
            {upcoming.length ? list(upcoming) : <EmptyState title="Nu sunt evenimente programate" />}
          </div>
          <div className="lg:sticky lg:top-24"><Calendar events={events} today={today} /></div>
        </div>
      </Section>
      {past.length > 0 && <Section className="bg-lavender-soft"><Heading title="Evenimente trecute" />{list(past)}</Section>}
      <VisitCta />
    </>
  );
}
