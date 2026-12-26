"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "@/lib/format";

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      className={cx("anim-rise m-auto max-h-[92dvh] w-[94vw] rounded-3xl bg-cream p-0 text-ink shadow-lift backdrop:bg-ink/50", wide ? "max-w-5xl" : "max-w-2xl")}>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink/10 bg-cream px-6 py-4">
        <h2 className="text-xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Închide" className="cursor-pointer rounded-full p-2 hover:bg-ink/5"><X className="size-5" aria-hidden /></button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

export function PageTitle({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl sm:text-3xl">{title}</h1>{text && <p className="mt-1 max-w-2xl text-sm text-muted">{text}</p>}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const badges: Record<string, [string, string]> = {
  Draft: ["Ciornă", "bg-ink/8"], Published: ["Publicat", "bg-mint"], Archived: ["Arhivat", "bg-peach"],
  Pending: ["În așteptare", "bg-butter"], Approved: ["Aprobat", "bg-mint"], Rejected: ["Respins", "bg-pink"],
  Public: ["Publică", "bg-sky"], Staff: ["Doar personal", "bg-lavender"], Restricted: ["Restricționată", "bg-pink"],
};
export function Badge({ value }: { value: string }) {
  const [label, tone] = badges[value] ?? [value, "bg-ink/8"];
  return <span className={cx("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold", tone)}>{label}</span>;
}

export function Loading() {
  return <div className="space-y-3" role="status" aria-label="Se încarcă">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}</div>;
}

export function ErrorNote({ error }: { error: unknown }) {
  return <p role="alert" className="rounded-2xl bg-rose-100 p-4 font-bold text-rose-900">{error instanceof Error ? error.message : "A apărut o eroare."}</p>;
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-center gap-3">
      <button type="button" className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Înapoi</button>
      <span className="text-sm font-bold text-muted">{page} / {totalPages}</span>
      <button type="button" className="btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Înainte</button>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" className="mb-5 flex flex-wrap gap-2">
      {tabs.map(([key, label]) => (
        <button key={key} role="tab" type="button" aria-selected={value === key} onClick={() => onChange(key)}
          className={cx("cursor-pointer rounded-full px-4 py-1.5 text-sm font-extrabold ring-1 ring-lavender", value === key ? "bg-violet text-white" : "bg-white")}>{label}</button>
      ))}
    </div>
  );
}
