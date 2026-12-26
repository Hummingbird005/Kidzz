import { ArrowRight, CalendarDays, Images, MapPin, Users, Video } from "lucide-react";
import Link from "next/link";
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

export function GroupCard({ group }: { group: Group }) {
  const theme = mascotTheme[group.mascot];
  return (
    <Lift className="h-full">
      <article className="card group relative flex h-full flex-col overflow-hidden">
        <div className={cx("relative grid h-44 place-items-center", theme.soft)}>
          {group.image
            ? <Photo image={group.image} className="h-full w-full" />
            : <Mascot kind={group.mascot} className="h-36 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3" />}
          {group.image && <span className={cx("absolute -bottom-6 right-4 rounded-full p-1.5 ring-4 ring-white", theme.bg)}><Mascot kind={group.mascot} className="size-12" /></span>}
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className={cx("mb-2 flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold", theme.bg)}>
            <Users className="size-4" aria-hidden /> {ages(group.ageFromYears, group.ageToYears)}
          </p>
          <h3 className="text-2xl">{group.name}</h3>
          <p className="mt-2 flex-1 text-muted">{group.shortDescription}</p>
          <Link href={`/grupe/${group.slug}`} className="mt-4 flex items-center gap-2 font-extrabold text-violet after:absolute after:inset-0">
            Vezi grupa <span className="sr-only">{group.name}</span><ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </div>
      </article>
    </Lift>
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
          <p className="mt-1 text-sm font-semibold text-muted">{[gallery.groupName, gallery.category, gallery.publishedAt && formatDate(gallery.publishedAt)].filter(Boolean).join(" · ")}</p>
          <p className="mt-3 flex gap-4 text-sm font-bold text-violet">
            <span className="flex items-center gap-1.5"><Images className="size-4" aria-hidden />{plural(gallery.imageCount, "fotografie", "fotografii")}</span>
            {gallery.videoCount > 0 && <span className="flex items-center gap-1.5"><Video className="size-4" aria-hidden />{plural(gallery.videoCount, "video", "video")}</span>}
          </p>
        </div>
      </article>
    </Lift>
  );
}

export function AnnouncementCard({ item }: { item: Announcement }) {
  return (
    <Lift className="h-full">
      <article className="card group relative flex h-full flex-col overflow-hidden">
        <div className="h-40 bg-butter-soft">
          {item.image ? <Photo image={item.image} className="h-full w-full" /> : <div className="grid h-full place-items-center"><Mascot kind="Ladybug" className="h-32" /></div>}
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-muted">
            <time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>
            {item.isImportant && <span className="rounded-full bg-peach px-2.5 py-0.5 font-extrabold text-ink">Important</span>}
          </p>
          <h3 className="mt-2 text-xl">{item.title}</h3>
          <p className="mt-2 flex-1 text-muted">{item.summary}</p>
          <Link href={`/noutati/${item.slug}`} className="mt-4 flex items-center gap-2 font-extrabold text-violet after:absolute after:inset-0">
            Citește mai mult <span className="sr-only">despre {item.title}</span><ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </article>
    </Lift>
  );
}

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="card flex gap-4 p-5 sm:gap-6">
      <div className="grid size-20 shrink-0 place-content-center rounded-3xl bg-mint text-center">
        <span className="font-display text-3xl font-extrabold leading-none">{dayOf(event.startsAt)}</span>
        <span className="text-sm font-extrabold uppercase">{monthOf(event.startsAt)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-xl">{event.title}</h3>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-muted">
          <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{formatDateTime(event.startsAt)}</span>
          {event.location && <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{event.location}</span>}
          {event.groupName && <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden />{event.groupName}</span>}
        </p>
        <p className="mt-2 whitespace-pre-line text-muted">{event.description}</p>
        {event.image && <Photo image={event.image} className="mt-3 max-h-56 w-full rounded-2xl" />}
      </div>
    </article>
  );
}
