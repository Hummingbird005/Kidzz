import { EmptyState, Pagination, PageHero, Section, VisitCta } from "@/components/ui/Section";
import { AnnouncementCard } from "@/features/public/cards";
import { api } from "@/services/server";
import type { AnnouncementCard as Announcement, Paged } from "@/types";

export const metadata = { title: "Noutăți și anunțuri", description: "Cele mai recente anunțuri pentru părinți.", alternates: { canonical: "/noutati" } };

export default async function News({ searchParams }: { searchParams: Promise<{ pagina?: string; cauta?: string }> }) {
  const { pagina, cauta } = await searchParams;
  const query = new URLSearchParams({ pageSize: "9", page: String(Number(pagina) || 1), search: cauta?.slice(0, 100) ?? "" });
  const data = await api<Paged<Announcement>>(`announcements?${query}`);
  return (
    <>
      <PageHero title="Noutăți și anunțuri" text="Tot ce este important pentru părinți, într-un singur loc." mascot="Ladybug" tone="bg-butter-soft" />
      <Section>
        <form role="search" action="/noutati" className="mx-auto mb-8 flex max-w-md gap-2">
          <label htmlFor="cauta" className="sr-only">Caută în anunțuri</label>
          <input id="cauta" name="cauta" type="search" defaultValue={cauta} placeholder="Caută în anunțuri…" className="input" />
          <button type="submit" className="btn-primary">Caută</button>
        </form>
        {data.items.length === 0
          ? <EmptyState title="Niciun anunț găsit" mascot="Ladybug" />
          : <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((a) => <li key={a.id}><AnnouncementCard item={a} /></li>)}</ul>}
        <Pagination page={data.page} totalPages={data.totalPages} href={(p) => `/noutati?${new URLSearchParams({ pagina: String(p), ...(cauta ? { cauta } : {}) })}`} />
      </Section>
      <VisitCta />
    </>
  );
}
