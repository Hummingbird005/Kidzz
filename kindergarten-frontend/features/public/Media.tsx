"use client";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MotionProvider } from "@/animations/motion";
import type { Photo, Video } from "@/types";

/** Masonry grid with a keyboard and swipe friendly lightbox. */
export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef(0);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
    if (index === null) dialog.current?.close();
  }, [index]);

  const current = index === null ? null : photos[index];
  return (
    <MotionProvider>
      <ul className="columns-2 gap-4 lg:columns-3">
        {photos.map((p, i) => (
          <motion.li key={p.id} className="mb-4 break-inside-avoid" initial={{ y: 16 }} whileInView={{ y: 0 }} viewport={{ once: true }}>
            <button type="button" onClick={() => setIndex(i)} className="group block w-full cursor-zoom-in overflow-hidden rounded-xl bg-sky-soft"
              aria-label={`Deschide fotografia ${i + 1}${p.caption ? `: ${p.caption}` : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image.thumbUrl} alt={p.image.alt || p.caption} width={p.image.width ?? 800} height={p.image.height ?? 600} loading="lazy"
                className="h-auto w-full transition-transform duration-500 group-hover:scale-105" />
            </button>
          </motion.li>
        ))}
      </ul>
      <dialog ref={dialog} aria-label="Vizualizare fotografie" onClose={() => setIndex(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); }}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-ink/95 p-4 text-white backdrop:bg-ink">
        {current && (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <AnimatePresence mode="wait">
              <motion.img key={current.id} src={current.image.url} alt={current.image.alt || current.caption}
                initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}
                className="max-h-[80dvh] max-w-full rounded-2xl object-contain" />
            </AnimatePresence>
            <p className="text-center font-semibold" aria-live="polite">{current.caption} <span className="text-white/60">{index! + 1} / {photos.length}</span></p>
            <div className="flex gap-3">
              <button type="button" className="btn btn-sm bg-white text-ink hover:bg-butter" onClick={() => step(-1)} aria-label="Fotografia anterioară"><ChevronLeft aria-hidden /></button>
              <button type="button" className="btn btn-sm bg-white text-ink hover:bg-butter" onClick={() => setIndex(null)} autoFocus><X className="size-4" aria-hidden /> Închide</button>
              <button type="button" className="btn btn-sm bg-white text-ink hover:bg-butter" onClick={() => step(1)} aria-label="Fotografia următoare"><ChevronRight aria-hidden /></button>
            </div>
          </div>
        )}
      </dialog>
    </MotionProvider>
  );
}

/** External players load only after a click, so no third-party request happens without the visitor asking. */
export function VideoList({ videos }: { videos: Video[] }) {
  const [active, setActive] = useState<number[]>([]);
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {videos.map((v) => (
        <li key={v.id} className="card overflow-hidden">
          <div className="aspect-video bg-ink">
            {v.provider === "File" ? <video controls preload="metadata" src={v.url ?? undefined} className="h-full w-full" />
              : active.includes(v.id) ? (
                <iframe title={v.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" referrerPolicy="strict-origin-when-cross-origin"
                  src={v.provider === "YouTube" ? `https://www.youtube-nocookie.com/embed/${v.externalId}?autoplay=1` : `https://player.vimeo.com/video/${v.externalId}?autoplay=1&dnt=1`} />
              ) : (
                <button type="button" onClick={() => setActive([...active, v.id])} className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-3 text-white">
                  <span className="grid size-16 place-items-center rounded-full bg-white text-brand"><Play className="size-7" aria-hidden /></span>
                  <span className="text-sm font-semibold">Redă de pe {v.provider} (se aplică politica furnizorului)</span>
                </button>
              )}
          </div>
          <p className="p-4 font-bold">{v.title}</p>
        </li>
      ))}
    </ul>
  );
}
