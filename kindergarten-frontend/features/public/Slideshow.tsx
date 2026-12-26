"use client";
import { ChevronLeft, ChevronRight, Maximize, Minimize, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/format";
import { srcSet } from "@/lib/images";
import type { Photo } from "@/types";

const SECONDS = 5; // keep in step with .anim-slide-time
const IDLE = 3000;

export interface SlideshowProps { title: string; text?: string; photos: Photo[]; start: number; autoPlay?: boolean; onClose: () => void }

/**
 * Full-screen slideshow. The photos sit in a native scroll-snap track, so a finger moves them directly on phones;
 * arrows, thumbnails, the keyboard and the timer all scroll the same track.
 */
export function Slideshow({ title, text, photos, start, autoPlay = false, onClose }: SlideshowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(start);
  const current = useRef(start);
  const [seen, setSeen] = useState(() => new Set([start]));
  const [playing, setPlaying] = useState(autoPlay && photos.length > 1);
  const [idle, setIdle] = useState(false);
  const [full, setFull] = useState(false);
  const many = photos.length > 1;

  const show = useCallback((i: number) => { current.current = i; setIndex(i); setSeen((s) => new Set([...s, i - 1, i, i + 1])); }, []);
  const go = useCallback((to: number) => {
    const next = (to + photos.length) % photos.length;
    // Neighbours slide; a longer jump would rush every photo in between past the eye.
    const near = Math.abs(next - current.current) === 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    show(next);
    track.current?.scrollTo({ left: next * track.current.clientWidth, behavior: near ? "smooth" : "instant" });
  }, [photos.length, show]);

  // Open on the chosen photo, keep the page behind still, and keep the photo in place when the screen turns.
  useEffect(() => {
    const box = dialog.current!, list = track.current!;
    if (!box.open) box.showModal();
    const place = () => list.scrollTo({ left: current.current * list.clientWidth, behavior: "instant" });
    place();
    show(current.current);
    const resized = new ResizeObserver(place);
    resized.observe(list);
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    const onFull = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      resized.disconnect();
      document.documentElement.style.overflow = overflow;
      document.removeEventListener("fullscreenchange", onFull);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, [show]);

  // A swipe settles on a photo: read which one.
  useEffect(() => {
    const list = track.current!;
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { const i = Math.round(list.scrollLeft / list.clientWidth); if (i !== current.current) show(i); }, 100);
    };
    list.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.clearTimeout(timer); list.removeEventListener("scroll", onScroll); };
  }, [show]);

  useEffect(() => {
    const thumb = strip.current?.children[index] as HTMLElement | undefined;
    if (thumb) strip.current!.scrollTo({ left: thumb.offsetLeft - (strip.current!.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => go(index + 1), SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, index, go]);

  // While it plays, the controls step aside until the visitor moves, taps or presses a key.
  const idleTimer = useRef(0);
  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    if (playing) idleTimer.current = window.setTimeout(() => setIdle(true), IDLE);
  }, [playing]);
  useEffect(() => { wake(); return () => window.clearTimeout(idleTimer.current); }, [wake]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    wake();
    const onButton = (e.target as HTMLElement).closest("button");
    const actions: Record<string, () => void> = {
      ArrowRight: () => go(current.current + 1), ArrowLeft: () => go(current.current - 1), Home: () => go(0), End: () => go(photos.length - 1),
      ...(!onButton && many && { " ": () => setPlaying((p) => !p) }),
    };
    const action = actions[e.key];
    if (action && many) { e.preventDefault(); action(); }
  };

  const photo = photos[index];
  const chrome = cx("transition-opacity duration-300", idle && "pointer-events-none opacity-0 has-focus-visible:pointer-events-auto has-focus-visible:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100");
  return (
    <dialog ref={dialog} aria-label={`Fotografii: ${title}`} onClose={onClose} onKeyDown={onKeyDown} onPointerMove={wake} onPointerDown={wake}
      className={cx("m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-ink p-0 text-white backdrop:bg-ink [&_:focus-visible]:outline-butter", idle && "cursor-none")}>
      <div className="flex h-full flex-col">
        <div className={cx("flex items-center gap-1 py-2 pl-5 pr-2 sm:gap-2 sm:pl-8 sm:pr-5", chrome)}>
          <div className="mr-auto min-w-0">
            <h2 className="truncate text-lg leading-tight tracking-normal sm:text-xl">{title}</h2>
            {text && <p className="truncate text-white/75 max-sm:hidden">{text}</p>}
          </div>
          <p className="whitespace-nowrap px-2 font-medium tabular-nums" aria-live={playing ? "off" : "polite"}><span className="sr-only">Fotografia </span>{index + 1} din {photos.length}</p>
          {many && <button type="button" className="slide-btn" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pauză" : "Redă automat"} title={playing ? "Pauză" : "Redă automat"}>{playing ? <Pause aria-hidden /> : <Play aria-hidden />}</button>}
          <button type="button" className="slide-btn max-sm:hidden" onClick={() => void (full ? document.exitFullscreen() : dialog.current?.requestFullscreen?.())} aria-label={full ? "Ieși din ecran complet" : "Ecran complet"} title={full ? "Ieși din ecran complet" : "Ecran complet"}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}</button>
          <button type="button" className="slide-btn" onClick={() => dialog.current?.close()} aria-label="Închide" title="Închide"><X aria-hidden /></button>
        </div>

        <div className="relative min-h-0 flex-1">
          <ul ref={track} tabIndex={0} aria-label="Fotografia afișată" className="-outline-offset-4 flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-contain [scrollbar-width:none]">
            {photos.map((p, i) => (
              <li key={p.id} className="h-full w-full shrink-0 snap-center snap-always sm:px-20" aria-hidden={i !== index}>
                {/* The thumbnail shows at once underneath; the large file follows for the current photo and its neighbours. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {seen.has(i) && <img src={p.image.url} srcSet={srcSet(p.image)} sizes="100vw" alt={p.image.alt || p.caption || `Fotografia ${i + 1}`} draggable={false} className="h-full w-full object-contain"
                  style={{ background: `url("${p.image.thumbUrl}") center / contain no-repeat` }} />}
              </li>
            ))}
          </ul>
          {many && (
            <>
              <button type="button" className={cx("slide-btn absolute left-4 top-1/2 !size-14 -translate-y-1/2 max-sm:hidden", chrome)} onClick={() => go(index - 1)} aria-label="Fotografia anterioară"><ChevronLeft className="!size-8" aria-hidden /></button>
              <button type="button" className={cx("slide-btn absolute right-4 top-1/2 !size-14 -translate-y-1/2 max-sm:hidden", chrome)} onClick={() => go(index + 1)} aria-label="Fotografia următoare"><ChevronRight className="!size-8" aria-hidden /></button>
            </>
          )}
        </div>

        <p className="min-h-12 px-5 pt-3 text-center text-lg">{photo.caption}</p>
        {many && (
          <ul ref={strip} aria-label="Toate fotografiile" className={cx("relative flex gap-2 overflow-x-auto px-5 pb-4 pt-2 [scrollbar-width:none] sm:pb-5", chrome)}>
            {photos.map((p, i) => (
              <li key={p.id} className="shrink-0 first:ml-auto last:mr-auto">
                <button type="button" onClick={() => go(i)} aria-label={`Fotografia ${i + 1}`} aria-current={i === index ? "true" : undefined}
                  className={cx("relative block h-14 w-18 cursor-pointer overflow-hidden rounded-md transition-opacity sm:h-16 sm:w-22", i === index ? "ring-3 ring-butter" : "opacity-55 hover:opacity-100")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image.thumbUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  {i === index && playing && <span key={index} aria-hidden className="anim-slide-time absolute inset-x-0 bottom-0 h-1.5 bg-butter" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
