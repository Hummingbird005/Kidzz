import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Section } from "@/components/ui/Section";
import { Photo } from "@/features/public/cards";
import { formatDate } from "@/lib/format";
import { api, siteUrl } from "@/services/server";
import type { AnnouncementDetail } from "@/types";

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => api<AnnouncementDetail>(`announcements/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const a = await load(props);
  return {
    title: a.metaTitle, description: a.metaDescription, alternates: { canonical: `/noutati/${a.card.slug}` },
    openGraph: { type: "article", title: a.metaTitle, description: a.metaDescription, publishedTime: a.card.publishedAt, images: a.card.image?.url },
  };
}

export default async function AnnouncementPage(props: Props) {
  const a = await load(props);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "NewsArticle", headline: a.card.title, datePublished: a.card.publishedAt,
    dateModified: a.updatedAt ?? a.card.publishedAt, image: a.card.image ? [`${siteUrl}${a.card.image.url}`] : undefined,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero title={a.card.title} mascot="Ladybug" tone="bg-butter-soft">
        <p className="mt-4 font-bold text-muted"><time dateTime={a.card.publishedAt}>{formatDate(a.card.publishedAt)}</time>{a.authorName && ` · ${a.authorName}`}</p>
      </PageHero>
      <Section>
        <article className="mx-auto max-w-3xl">
          {a.card.image && <Photo image={a.card.image} thumb={false} eager className="mb-8 w-full rounded-[2rem] shadow-soft" />}
          <p className="mb-6 text-xl font-semibold">{a.card.summary}</p>
          {/* Sanitised on the server with an allow-list before it is stored. */}
          <div className="prose-kg" dangerouslySetInnerHTML={{ __html: a.contentHtml }} />
          <Link href="/noutati" className="btn-secondary mt-8">Toate noutățile</Link>
        </article>
      </Section>
    </>
  );
}
