import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { PhotoGrid } from "@/features/public/Album";
import { albumFacts } from "@/features/public/cards";
import { VideoList } from "@/features/public/Media";
import { api } from "@/services/server";
import type { GalleryDetail } from "@/types";

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => api<GalleryDetail>(`galleries/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { gallery } = await load(props);
  return {
    title: gallery.title, description: gallery.description || undefined,
    alternates: { canonical: `/galerie/${gallery.slug}` }, openGraph: { title: gallery.title, images: gallery.cover?.url },
  };
}

export default async function GalleryPage(props: Props) {
  const { gallery, images, videos } = await load(props);
  return (
    <>
      <PageHero title={gallery.title} text={gallery.description} mascot="Butterfly" tone="bg-pink">
        <p className="mt-3 text-lg">{albumFacts(gallery)}</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-lg font-semibold">
          <Link href="/galerie" className="underline">Toate albumele</Link>
          {gallery.event && <Link href={`/evenimente#${gallery.event.slug}`} className="underline">Despre eveniment</Link>}
          {gallery.groupSlug && <Link href={`/grupe/${gallery.groupSlug}`} className="underline">{gallery.groupName}</Link>}
        </p>
      </PageHero>
      <Section>
        {images.length === 0 && videos.length === 0 && <EmptyState title="Galeria nu are încă fotografii publicate" />}
        {images.length > 0 && <PhotoGrid title={gallery.title} text={albumFacts(gallery)} photos={images} />}
        {videos.length > 0 && <div className="mt-10"><VideoList videos={videos} /></div>}
      </Section>
      <VisitCta />
    </>
  );
}
