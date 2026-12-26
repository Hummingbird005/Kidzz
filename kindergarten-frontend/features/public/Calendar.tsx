"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";
import type { EventItem } from "@/types";

const zoneDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" });
const title = new Intl.DateTimeFormat("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" });
const weekdays = ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"];

const arrow = "grid size-11 cursor-pointer place-items-center rounded-full hover:bg-ink/8";

export function Calendar({ events, today }: { events: EventItem[]; today: string }) {
  const [year, month] = today.split("-").map(Number);
  // Opens on the month of the next event, not on an empty one.
  const [offset, setOffset] = useState(() => {
    const next = events.map((e) => zoneDay.format(new Date(e.startsAt))).filter((d) => d >= today).sort()[0];
    if (!next) return 0;
    const [y, m] = next.split("-").map(Number);
    return (y - year) * 12 + m - month;
  });
  const first = new Date(Date.UTC(year, month - 1 + offset, 1));
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const key = (day: number) => `${first.toISOString().slice(0, 8)}${String(day).padStart(2, "0")}`;
  const byDay = new Map<string, EventItem[]>();
  for (const e of events) {
    const k = zoneDay.format(new Date(e.startsAt));
    byDay.set(k, [...(byDay.get(k) ?? []), e]);
  }

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className={arrow} onClick={() => setOffset(offset - 1)} aria-label="Luna anterioară"><ChevronLeft className="size-5" aria-hidden /></button>
        <h2 className="text-xl first-letter:uppercase" aria-live="polite">{title.format(first)}</h2>
        <button type="button" className={arrow} onClick={() => setOffset(offset + 1)} aria-label="Luna următoare"><ChevronRight className="size-5" aria-hidden /></button>
      </div>
      <div aria-hidden className="grid grid-cols-7 text-center text-sm text-muted">{weekdays.map((d) => <span key={d}>{d}</span>)}</div>
      <ol className="mt-2 grid grid-cols-7 gap-1 text-center tabular-nums">
        {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} aria-hidden />)}
        {Array.from({ length }, (_, i) => {
          const list = byDay.get(key(i + 1));
          const isToday = key(i + 1) === today;
          return (
            <li key={i} aria-current={isToday ? "date" : undefined} className={cx("aspect-square rounded-lg", isToday && "ring-2 ring-inset ring-brand")}>
              {list
                ? <a href={`#${list[0].slug}`} title={list.map((e) => e.title).join(", ")} className="grid h-full place-items-center rounded-lg bg-butter font-bold hover:bg-ink hover:text-white">{i + 1}<span className="sr-only">: {list.map((e) => e.title).join(", ")}</span></a>
                : <span className="grid h-full place-items-center">{i + 1}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 flex items-center gap-2 border-t border-ink/12 pt-4 text-muted"><span aria-hidden className="size-4 rounded bg-butter" />Zi cu eveniment</p>
    </div>
  );
}
