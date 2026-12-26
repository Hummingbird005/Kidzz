"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";
import type { EventItem } from "@/types";

const zoneDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" });
const title = new Intl.DateTimeFormat("ro-RO", { month: "long", year: "numeric", timeZone: "UTC" });
const weekdays = ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"];

export function Calendar({ events, today }: { events: EventItem[]; today: string }) {
  const [offset, setOffset] = useState(0);
  const [year, month] = today.split("-").map(Number);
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
    <div className="card p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" className="btn-secondary btn-sm" onClick={() => setOffset(offset - 1)} aria-label="Luna anterioară"><ChevronLeft className="size-4" aria-hidden /></button>
        <h2 className="text-xl capitalize" aria-live="polite">{title.format(first)}</h2>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setOffset(offset + 1)} aria-label="Luna următoare"><ChevronRight className="size-4" aria-hidden /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-extrabold text-muted">{weekdays.map((d) => <span key={d}>{d}</span>)}</div>
      <ol className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => <li key={`e${i}`} aria-hidden />)}
        {Array.from({ length }, (_, i) => {
          const list = byDay.get(key(i + 1)) ?? [];
          return (
            <li key={i} className={cx("min-h-12 rounded-xl p-1 text-sm sm:min-h-20", list.length ? "bg-mint-soft" : "bg-ink/3", key(i + 1) === today && "ring-2 ring-violet")}>
              <span className="font-bold">{i + 1}</span>
              {list.map((e) => (
                <a key={e.id} href={`#${e.slug}`} title={e.title} className="mt-0.5 block truncate rounded-md bg-mint px-1 text-xs font-bold">
                  <span className="sr-only sm:not-sr-only">{e.title}</span><span aria-hidden className="sm:hidden">●</span>
                </a>
              ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
