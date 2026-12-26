import type { Metadata } from "next";
import { Mascot, mascotTheme } from "@/components/illustrations/Mascot";
import { Heading, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { EventCard, GalleryCard, Photo } from "@/features/public/cards";
import { Curriculum } from "@/features/public/Curriculum";
import { PhotoGrid } from "@/features/public/Album";
import { VideoList } from "@/features/public/Media";
import { Timeline } from "@/features/public/Timeline";
import { ages, cx } from "@/lib/format";
import { api } from "@/services/server";
import type { GroupDetail } from "@/types";

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => api<GroupDetail>(`groups/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { card } = await load(props);
  return { title: card.name, description: card.shortDescription, alternates: { canonical: `/grupe/${card.slug}` }, openGraph: { title: card.name, images: card.image?.url } };
}

export default async function GroupPage(props: Props) {
  const g = await load(props);
  const theme = mascotTheme[g.card.mascot];
  return (
    <>
      <PageHero title={g.card.name} text={g.card.shortDescription} mascot={g.card.mascot} tone={theme.bg}>
        <p className="mt-5 font-display text-3xl font-bold">{ages(g.card.ageFromYears, g.card.ageToYears)}</p>
      </PageHero>

      <Section>
        <div className={cx("grid gap-10", g.staff.length > 0 ? "lg:grid-cols-[1.3fr_1fr]" : "max-w-3xl")}>
          <div>
            {g.card.image && <Photo image={g.card.image} thumb={false} eager className="mb-6 aspect-[16/9] w-full rounded-[1.25rem]" />}
            <h2 className="text-3xl">Despre grupă</h2>
            <p className="mt-3 whitespace-pre-line text-lg text-muted">{g.description}</p>
            {g.educationalInfo && (<><h2 className="mt-8 text-3xl">Informații educaționale</h2><p className="mt-3 whitespace-pre-line text-lg text-muted">{g.educationalInfo}</p></>)}
          </div>
          {g.staff.length > 0 && (
            <aside aria-label="Echipa grupei" className="space-y-4">
              <h2 className="text-2xl">Echipa grupei</h2>
              {g.staff.map((p) => (
                <div key={p.fullName} className="card flex gap-4 p-5">
                  {p.photo ? <Photo image={p.photo} className="size-20 shrink-0 rounded-full" /> : <span className={cx("grid size-20 shrink-0 place-items-center rounded-full", theme.bg)}><Mascot kind={g.card.mascot} className="size-16" /></span>}
                  <div>
                    <h3 className="text-lg">{p.fullName}</h3>
                    <p className="font-semibold text-brand">{p.title || (p.role === "Educator" ? "Educatoare" : "Personal auxiliar")}</p>
                    <p className="mt-1 text-muted">{p.bio}</p>
                  </div>
                </div>
              ))}
            </aside>
          )}
        </div>
      </Section>

      {g.schedule && g.schedule.activities.length > 0 && (
        <Section className={theme.soft}>
          <Heading title="Programul grupei" text={g.schedule.isGeneral ? "Grupa urmează programul general al grădiniței." : undefined} />
          <Timeline activities={g.schedule.activities} />
        </Section>
      )}
      {g.programs.length > 0 && (
        <Section><Heading title="Activități educaționale" /><Curriculum categories={g.categories} programs={g.programs} /></Section>
      )}
      {g.photos.length > 0 && <Section className="bg-sky-soft"><Heading title="Galerie foto" /><PhotoGrid title={g.card.name} photos={g.photos} /></Section>}
      {g.videos.length > 0 && <Section><Heading title="Galerie video" /><VideoList videos={g.videos} /></Section>}
      {g.galleries.length > 0 && (
        <Section className="!pt-0"><Heading title="Albumele grupei" /><ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{g.galleries.map((x) => <li key={x.id}><GalleryCard gallery={x} /></li>)}</ul></Section>
      )}
      {g.events.length > 0 && (
        <Section className="bg-mint-soft"><Heading title="Evenimentele grupei" /><ul className="max-w-4xl">{g.events.map((e) => <li key={e.id}><EventCard event={e} /></li>)}</ul></Section>
      )}
      <VisitCta />
    </>
  );
}
