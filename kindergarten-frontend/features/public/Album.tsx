"use client";
import { Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { cx, plural } from "@/lib/format";
import { srcSet } from "@/lib/images";
import { request } from "@/services/browser";
import type { GalleryDetail, Photo } from "@/types";

// Most visitors only look at the page, so the slideshow is downloaded with the first click.
const Slideshow = dynamic(() => import("./Slideshow").then((m) => m.Slideshow), { ssr: false });

type Open = { photos: Photo[]; start: number; autoPlay: boolean };

/** On wide screens the first photo takes half of a 4 × 2 grid; the others share the rest, by how many there are. */
const span = (count: number, i: number) => (count === 2 ? "sm:col-span-2 sm:row-span-2" : count === 3 || (count === 4 && i === 0) ? "sm:col-span-2" : "");

/** An event's photos as a mosaic. Any of them opens the slideshow with the whole album. */
export function AlbumMosaic({ slug, title, text, preview, count, eager, children }: { slug: string; title: string; text?: string; preview: Photo[]; count: number; eager?: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async (id: number, autoPlay = false) => {
    setBusy(true);
    let photos = preview;
    // If the rest cannot be loaded, the photos already on the page still open.
    if (count > preview.length) photos = await request<GalleryDetail>("GET", `galleries/${slug}`).then((d) => d.images, () => preview);
    setBusy(false);
    setOpen({ photos, start: Math.max(0, photos.findIndex((p) => p.id === id)), autoPlay });
  };

  const rest = preview.slice(1);
  const more = count - preview.length;
  return (
    <div aria-busy={busy} className={cx(busy && "cursor-progress")}>
      <ul className={cx("grid grid-cols-2 gap-2 sm:gap-3", preview.length > 1 && "sm:aspect-[2/1] sm:grid-cols-4 sm:grid-rows-2")}>
        <li className={cx("col-span-2 aspect-[3/2]", preview.length > 1 ? "sm:row-span-2 sm:aspect-auto" : "sm:aspect-[2/1]")}>
          <Tile photo={preview[0]} label={`Deschide fotografia 1 din albumul ${title}`} sizes="(min-width: 640px) 600px, 100vw" eager={eager} onClick={() => start(preview[0].id)} />
        </li>
        {rest.map((p, i) => (
          <li key={p.id} className={cx("aspect-[4/3] sm:aspect-auto", rest.length % 2 === 1 && i === rest.length - 1 && "max-sm:col-span-2 max-sm:aspect-[2/1]", span(preview.length, i))}>
            <Tile photo={p} label={`Deschide fotografia ${i + 2} din albumul ${title}`} sizes={span(preview.length, i) ? "(min-width: 640px) 600px, 50vw" : "(min-width: 640px) 300px, 50vw"} onClick={() => start(p.id)} more={i === rest.length - 1 ? more : 0} />
          </li>
        ))}
      </ul>
      {(count > 1 || children) && <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">{count > 1 && <button type="button" className="btn-primary" onClick={() => start(preview[0].id, true)}><Play className="size-5" aria-hidden />Pornește prezentarea</button>}{children}</div>}
      {open && <Slideshow title={title} text={text} {...open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Tile({ photo, label, sizes, eager, more = 0, onClick }: { photo: Photo; label: string; sizes: string; eager?: boolean; more?: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`${label}${more > 0 ? `, încă ${plural(more, "fotografie", "fotografii")}` : ""}`}
      className="group relative block h-full w-full cursor-zoom-in overflow-hidden rounded-xl bg-ink/8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.image.thumbUrl} srcSet={srcSet(photo.image)} sizes={sizes} alt={photo.image.alt || photo.caption} loading={eager ? "eager" : "lazy"} decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      {more > 0 && <span aria-hidden className="absolute inset-0 grid place-items-center bg-ink/60 font-display text-3xl font-bold text-white">+{more}</span>}
    </button>
  );
}

/** Every photo of an album in rows of equal height, uncropped as far as the row allows. */
export function PhotoGrid({ title, text, photos }: { title: string; text?: string; photos: Photo[] }) {
  const [open, setOpen] = useState<Omit<Open, "photos"> | null>(null);
  return (
    <>
      {photos.length > 1 && <button type="button" className="btn-primary mb-6" onClick={() => setOpen({ start: 0, autoPlay: true })}><Play className="size-5" aria-hidden />Pornește prezentarea</button>}
      <ul className="flex flex-wrap gap-2 [--row:9rem] sm:gap-3 sm:[--row:16rem]">
        {photos.map((p, i) => {
          const ratio = Math.min(2.2, Math.max(0.6, (p.image.width ?? 4) / (p.image.height ?? 3)));
          return (
            <li key={p.id} className="h-(--row)" style={{ flex: `${ratio} 1 calc(${ratio} * var(--row))` }}>
              <Tile photo={p} label={`Deschide fotografia ${i + 1}${p.caption ? `: ${p.caption}` : ""}`} sizes={`(min-width: 640px) ${Math.round(ratio * 320)}px, 60vw`} onClick={() => setOpen({ start: i, autoPlay: false })} />
            </li>
          );
        })}
        {/* Keeps the last row from stretching. */}
        <li aria-hidden className="h-0" style={{ flex: "20 1 0" }} />
      </ul>
      {open && <Slideshow title={title} text={text} photos={photos} {...open} onClose={() => setOpen(null)} />}
    </>
  );
}
