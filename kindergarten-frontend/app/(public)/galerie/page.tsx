import { Choices, EmptyState, Pagination, PageHero, Section, withoutGrupa } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { EventAlbum } from "@/features/public/cards";
import { api } from "@/services/server";
import type { GalleryCard as Gallery, GroupCard, Paged } from "@/types";

export const metadata = { title: "Galerie foto-video", description: "Albume foto și video din activitățile grădiniței.", alternates: { canonical: "/galerie" } };

type Search = { grupa?: string; categorie?: string; pagina?: string };

export default async function Galleries({ searchParams }: { searchParams: Promise<Search> }) {
  const filter = await searchParams;
  const link = (next: Search) => {
    const query = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => !!e[1]));
    return `/galerie${query.size ? `?${query}` : ""}`;
  };
  const query = new URLSearchParams({ pageSize: "6", page: String(Number(filter.pagina) || 1) });
  if (filter.grupa) query.set("group", filter.grupa);
  if (filter.categorie) query.set("category", filter.categorie);
  const [data, groups, categories] = await Promise.all([
    api<Paged<Gallery>>(`galleries?${query}`), api<GroupCard[]>("groups"), api<string[]>("galleries/categories"),
  ]);

  const chips = (label: string, key: "grupa" | "categorie", options: [string, string][]) => options.length > 0 && (
    <Choices label={label} items={[["", "Toate"] as [string, string], ...options].map(([value, text]) => ({
      href: link({ ...filter, [key]: value, pagina: undefined }), text, active: (filter[key] ?? "") === value,
    }))} />
  );

  return (
    <>
      <PageHero title="Galerie foto-video" text="Câte un album pentru fiecare eveniment. Fotografiile sunt publicate numai cu acordul părinților." mascot="Butterfly" tone="bg-pink" />
      <Section>
        {chips("Grupa", "grupa", groups.map((g) => [g.slug, withoutGrupa(g.name)]))}
        {chips("Categorie", "categorie", categories.map((c) => [c, c]))}
        <div className="mt-8">
          {data.items.length === 0
            ? <EmptyState title="Nu există încă galerii" text="Reveniți curând pentru fotografii noi." mascot="Butterfly" />
            : <ul className="space-y-16 sm:space-y-20">{data.items.map((g, i) => <li key={g.id}><EventAlbum gallery={g} eager={i === 0} /></li>)}</ul>}
        </div>
        <Pagination page={data.page} totalPages={data.totalPages} href={(p) => link({ ...filter, pagina: String(p) })} />
      </Section>
      <VisitCta />
    </>
  );
}
