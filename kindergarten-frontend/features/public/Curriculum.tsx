"use client";
import { FileDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { MotionProvider } from "@/animations/motion";
import Link from "next/link";
import { useState } from "react";
import { colors, Icon } from "@/components/ui/Icon";
import { cx, formatDate } from "@/lib/format";
import type { Category, Program } from "@/types";

export function Curriculum({ categories, programs }: { categories: Category[]; programs: Program[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const visible = programs.filter((p) => selected === null || p.activities.some((a) => a.categoryId === selected));
  const byId = new Map(categories.map((c) => [c.id, c]));

  return (
    <MotionProvider>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c) => {
          const tone = colors[c.color] ?? colors.mint;
          return (
            <li key={c.id}>
              <button type="button" aria-pressed={selected === c.id} onClick={() => setSelected(selected === c.id ? null : c.id)}
                className={cx("card flex h-full w-full cursor-pointer flex-col items-start p-5 text-left transition-colors hover:border-ink", selected === c.id && "ring-3 !ring-brand")}>
                <span className={cx("mb-3 grid size-12 place-items-center rounded-xl", tone.bg)}><Icon name={c.icon} className="size-6" /></span>
                <span className="block font-display text-lg font-bold leading-tight">{c.name}</span>
                <span className="mt-1.5 block text-sm text-muted">{c.description}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-10 space-y-6" aria-live="polite">
        {visible.length === 0 && <p className="text-center text-muted">Nu există încă programe publicate pentru această selecție.</p>}
        <AnimatePresence initial={false}>
          {visible.map((p) => (
            <motion.article layout key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card p-6 sm:p-8">
              <h3 className="text-2xl">{p.title}</h3>
              <p className="mt-1 text-sm font-bold text-brand">
                {[p.periodStart && `${formatDate(p.periodStart)}${p.periodEnd ? ` – ${formatDate(p.periodEnd)}` : ""}`].filter(Boolean)}
              </p>
              <p className="mt-2 whitespace-pre-line text-muted">{p.description}</p>
              {p.groups.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {p.groups.map((g) => <li key={g.slug}><Link href={`/grupe/${g.slug}`} className="rounded-full bg-lavender-soft px-3 py-1 text-sm font-bold">{g.name}</Link></li>)}
                </ul>
              )}
              <ul className="mt-5 grid gap-3 md:grid-cols-2">
                {p.activities.filter((a) => selected === null || a.categoryId === selected).map((a, i) => {
                  const category = byId.get(a.categoryId);
                  return (
                    <li key={i} className={cx("rounded-xl p-4", (colors[category?.color ?? ""] ?? colors.mint).soft)}>
                      <p className="text-sm text-muted">{category?.name}</p>
                      <h4 className="text-lg">{a.title}</h4>
                      {a.description && <p className="text-sm">{a.description}</p>}
                      {a.objectives && <p className="mt-2 text-sm"><strong>Obiective: </strong>{a.objectives}</p>}
                    </li>
                  );
                })}
              </ul>
              {p.documentUrl && <a href={p.documentUrl} target="_blank" rel="noopener" className="btn-secondary btn-sm mt-5"><FileDown className="size-4" aria-hidden />{p.documentTitle}</a>}
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </MotionProvider>
  );
}
