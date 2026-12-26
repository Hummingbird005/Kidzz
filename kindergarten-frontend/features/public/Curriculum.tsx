"use client";
import { FileDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { colors, Icon } from "@/components/ui/Icon";
import { cx, formatDate } from "@/lib/format";
import type { Category, Program } from "@/types";

const choice = (active: boolean) => cx("flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-1.5 text-left transition-colors lg:gap-4 lg:border-transparent lg:py-2.5",
  active ? "border-ink bg-ink text-white" : "border-ink/25 hover:bg-ink/6");

/** Pick a domain on the left, see the activities that build it on the right. */
export function Curriculum({ categories, programs }: { categories: Category[]; programs: Program[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const visible = programs.filter((p) => selected === null || p.activities.some((a) => a.categoryId === selected));
  const byId = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="grid gap-10 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-16">
      <ul aria-label="Domenii" className="flex flex-wrap gap-2 lg:sticky lg:top-24 lg:block">
        <li><button type="button" aria-pressed={selected === null} onClick={() => setSelected(null)} className={choice(selected === null)}>Toate domeniile</button></li>
        {categories.map((c) => (
          <li key={c.id}>
            <button type="button" aria-pressed={selected === c.id} onClick={() => setSelected(selected === c.id ? null : c.id)} className={choice(selected === c.id)}>
              <span className={cx("hidden size-11 shrink-0 place-items-center rounded-lg text-ink lg:grid", (colors[c.color] ?? colors.mint).bg)}><Icon name={c.icon} className="size-6" /></span>
              <span><span className="block font-medium leading-tight lg:text-lg lg:font-semibold">{c.name}</span><span className="mt-0.5 hidden opacity-80 lg:block">{c.description}</span></span>
            </button>
          </li>
        ))}
      </ul>

      <div className="min-w-0 space-y-16" aria-live="polite">
        {visible.length === 0 && <p className="text-lg text-muted">Nu există încă activități publicate pentru acest domeniu.</p>}
        {visible.map((p) => (
          <article key={p.id}>
            <h3 className="text-3xl leading-tight">{p.title}</h3>
            {p.periodStart && <p className="mt-2 text-lg text-muted">{formatDate(p.periodStart)}{p.periodEnd && ` – ${formatDate(p.periodEnd)}`}</p>}
            <p className="mt-3 max-w-2xl whitespace-pre-line text-lg">{p.description}</p>
            {p.groups.length > 0 && (
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                {p.groups.map((g) => <Link key={g.slug} href={`/grupe/${g.slug}`} className="py-1 font-semibold text-brand underline underline-offset-4">{g.name}</Link>)}
              </p>
            )}
            <ul className="mt-6 border-t-2 border-ink">
              {p.activities.filter((a) => selected === null || a.categoryId === selected).map((a, i) => {
                const category = byId.get(a.categoryId);
                return (
                  <li key={i} className="flex gap-4 border-b border-ink/15 py-6 sm:gap-6">
                    <span title={category?.name} className={cx("grid size-12 shrink-0 place-items-center rounded-lg", (colors[category?.color ?? ""] ?? colors.mint).bg)}><Icon name={category?.icon ?? "book"} className="size-6" /></span>
                    <div>
                      <h4 className="text-2xl leading-tight">{a.title}</h4>
                      {a.description && <p className="mt-1.5 text-lg text-muted">{a.description}</p>}
                      {a.objectives && <p className="mt-1.5 text-lg"><strong className="font-semibold">Ce urmărim: </strong>{a.objectives}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {p.documentUrl && <a href={p.documentUrl} target="_blank" rel="noopener" className="btn-secondary mt-6"><FileDown className="size-4" aria-hidden />{p.documentTitle}</a>}
          </article>
        ))}
      </div>
    </div>
  );
}
