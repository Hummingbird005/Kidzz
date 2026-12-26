import Link from "next/link";
import { EmptyState, Pagination, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { GalleryCard } from "@/features/public/cards";
import { cx } from "@/lib/format";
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
  const query = new URLSearchParams({ pageSize: "12", page: String(Number(filter.pagina) || 1) });
  if (filter.grupa) query.set("group", filter.grupa);
  if (filter.categorie) query.set("category", filter.categorie);
  const [data, groups, categories] = await Promise.all([
    api<Paged<Gallery>>(`galleries?${query}`), api<GroupCard[]>("groups"), api<string[]>("galleries/categories"),
  ]);

  const chips = (label: string, key: "grupa" | "categorie", options: [string, string][]) => options.length > 0 && (
    <nav aria-label={label} className="mb-3 flex flex-wrap items-center gap-2">
      <span className="mr-1 w-20 text-muted">{label}:</span>
      {[["", "Toate"] as [string, string], ...options].map(([value, text]) => {
        const active = (filter[key] ?? "") === value;
        return <Link key={value} href={link({ ...filter, [key]: value, pagina: undefined })} aria-current={active ? "true" : undefined}
          className={cx("rounded-full px-4 py-2 font-medium border border-ink/25", active ? "border-ink bg-ink text-white" : "bg-white hover:border-ink")}>{text}</Link>;
      })}
    </nav>
  );

  return (
    <>
      <PageHero title="Galerie foto-video" text="Fotografiile sunt publicate numai cu acordul părinților." mascot="Butterfly" tone="bg-pink" />
      <Section>
        {chips("Grupa", "grupa", groups.map((g) => [g.slug, g.name]))}
        {chips("Categorie", "categorie", categories.map((c) => [c, c]))}
        <div className="mt-8">
          {data.items.length === 0
            ? <EmptyState title="Nu există încă galerii" text="Reveniți curând pentru fotografii noi." mascot="Butterfly" />
            : <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((g) => <li key={g.id}><GalleryCard gallery={g} /></li>)}</ul>}
        </div>
        <Pagination page={data.page} totalPages={data.totalPages} href={(p) => link({ ...filter, pagina: String(p) })} />
      </Section>
      <VisitCta />
    </>
  );
}
