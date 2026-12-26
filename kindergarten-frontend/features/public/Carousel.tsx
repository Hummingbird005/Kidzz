"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** Native scroll-snap: swiping costs no script, and the buttons only scroll the same list. */
export function Carousel({ label, slides }: { label: string; slides: { key: number; node: ReactNode }[] }) {
  const list = useRef<HTMLUListElement>(null);
  const move = (direction: number) => list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div role="group" aria-label={label}>
      <ul ref={list} tabIndex={0} className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 py-2 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8">
        {slides.map((s) => <li key={s.key} className="w-[82%] shrink-0 snap-start sm:w-[45%] lg:w-[31.5%]">{s.node}</li>)}
      </ul>
      {slides.length > 3 && (
        <div className="mt-6 hidden gap-2 sm:flex">
          <button type="button" className="btn-secondary btn-sm" onClick={() => move(-1)} aria-label="Albumele anterioare"><ChevronLeft className="size-5" aria-hidden /></button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => move(1)} aria-label="Albumele următoare"><ChevronRight className="size-5" aria-hidden /></button>
        </div>
      )}
    </div>
  );
}
