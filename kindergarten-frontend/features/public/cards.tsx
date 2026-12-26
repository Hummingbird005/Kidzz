import { ArrowRight, CalendarDays, Images, MapPin, Users, Video } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Lift } from "@/animations/motion";
import { Mascot, mascotTheme } from "@/components/illustrations/Mascot";
import { ages, cx, dayOf, formatDate, formatDateTime, monthOf, plural } from "@/lib/format";
import type { AnnouncementCard as Announcement, EventItem, GalleryCard as Gallery, GroupCard as Group, Image as Img } from "@/types";

/** API media is authorised per request and already resized, so it deliberately bypasses the image optimiser cache. */
export function Photo({ image, className, thumb = true, eager }: { image: Img; className?: string; thumb?: boolean; eager?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb ? image.thumbUrl : image.url} alt={image.alt} width={image.width ?? 800} height={image.height ?? 600}
    loading={eager ? "eager" : "lazy"} decoding="async" className={cx("object-cover", className)} />;
}

/** Groups as building blocks: on wide screens each older group stands on a taller block. */
export function GroupSteps({ groups }: { groups: Group[] }) {
  const sorted = [...groups].sort((a, b) => a.ageFromYears - b.ageFromYears || a.ageToYears - b.ageToYears);
  const steps = sorted.length <= 6;
  return (
    <ul className={cx("grid gap-4", steps ? "lg:grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:items-end lg:gap-3" : "sm:grid-cols-2 lg:grid-cols-4")}
      style={{ "--n": sorted.length } as CSSProperties}>
      {sorted.map((g, i) => (
        <li key={g.id} className="group relative flex items-stretch lg:block">
          <Mascot kind={g.mascot} className="relative z-10 -mr-5 w-28 shrink-0 self-center transition-transform duration-300 group-hover:-translate-y-2 lg:mx-auto lg:-mb-5 lg:mr-auto lg:w-4/5 lg:max-w-44" />
          <article className={cx("flex min-w-0 flex-1 flex-col rounded-[1.25rem] py-5 pl-9 pr-5 lg:min-h-(--h) lg:px-5 lg:pb-6 lg:pt-9", steps && "lg:rounded-b-none", mascotTheme[g.mascot].bg)}
            style={{ "--h": steps ? `${17 + i * 2.75}rem` : "18rem" } as CSSProperties}>
            <p className="font-display text-3xl font-bold leading-none lg:text-4xl">{ages(g.ageFromYears, g.ageToYears)}</p>
            <h3 className="mt-3 text-xl leading-tight"><Link href={`/grupe/${g.slug}`} className="after:absolute after:inset-0 group-hover:underline">{g.name}</Link></h3>
            <p className="mt-2">{g.shortDescription}</p>
            {g.image && <Photo image={g.image} className="mt-4 aspect-[4/3] w-full rounded-xl" />}
          </article>
        </li>
      ))}
    </ul>
  );
}

export function GalleryCard({ gallery }: { gallery: Gallery }) {
  return (
    <Lift className="h-full">
      <article className="card group relative h-full overflow-hidden">
        <div className="aspect-[4/3] bg-sky-soft">
          {gallery.cover
            ? <Photo image={gallery.cover} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
            : <div className="grid h-full place-items-center"><Mascot kind="Butterfly" className="w-28" /></div>}
        </div>
        <div className="p-5">
          <h3 className="text-xl"><Link href={`/galerie/${gallery.slug}`} className="after:absolute after:inset-0">{gallery.title}</Link></h3>
          <p className="mt-1 text-sm text-muted">{[gallery.groupName, gallery.category, gallery.publishedAt && formatDate(gallery.publishedAt)].filter(Boolean).join(" · ")}</p>
          <p className="mt-3 flex gap-4 text-sm font-semibold">
            <span className="flex items-center gap-1.5"><Images className="size-4" aria-hidden />{plural(gallery.imageCount, "fotografie", "fotografii")}</span>
            {gallery.videoCount > 0 && <span className="flex items-center gap-1.5"><Video className="size-4" aria-hidden />{plural(gallery.videoCount, "video", "video")}</span>}
          </p>
        </div>
      </article>
    </Lift>
  );
}

/** Announcements read as a list, because parents scan them by date. */
export function AnnouncementList({ items }: { items: Announcement[] }) {
  return (
    <ul className="border-t-2 border-ink">
      {items.map((item) => (
        <li key={item.id} className="group relative grid gap-x-8 gap-y-2 border-b border-ink/15 py-6 sm:grid-cols-[11rem_1fr_auto]">
          <p className="text-muted">
            <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>
            {item.isImportant && <span className="ml-3 rounded-md bg-coral/20 px-2 py-0.5 text-sm font-semibold text-ink sm:ml-0 sm:mt-2 sm:block sm:w-fit">Important</span>}
          </p>
          <div className="max-w-2xl">
            <h3 className="text-2xl leading-tight"><Link href={`/noutati/${item.slug}`} className="after:absolute after:inset-0 group-hover:underline">{item.title}</Link></h3>
            <p className="mt-1.5 text-lg text-muted">{item.summary}</p>
          </div>
          {item.image ? <Photo image={item.image} className="aspect-[4/3] w-full rounded-xl sm:w-44" />
            : <ArrowRight className="hidden size-6 self-center transition-transform group-hover:translate-x-1 sm:block" aria-hidden />}
        </li>
      ))}
    </ul>
  );
}

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="flex gap-5 border-b border-ink/15 py-6 sm:gap-8">
      <div className="grid h-20 w-20 shrink-0 place-content-center rounded-[1.25rem] bg-butter text-center">
        <span className="font-display text-4xl font-bold leading-none">{dayOf(event.startsAt)}</span>
        <span className="font-semibold leading-tight">{monthOf(event.startsAt)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-2xl leading-tight">{event.title}</h3>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-muted">
          <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{formatDateTime(event.startsAt)}</span>
          {event.location && <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{event.location}</span>}
          {event.groupName && <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{event.groupName}</span>}
        </p>
        <p className="mt-2 max-w-2xl whitespace-pre-line">{event.description}</p>
        {event.image && <Photo image={event.image} className="mt-4 max-h-72 w-full rounded-xl" />}
      </div>
    </article>
  );
}
