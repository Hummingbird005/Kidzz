"use client";
import { ArrowLeft, Inbox, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/format";

type ModalKind = "drawer" | "wide" | "small";
const modalShape: Record<ModalKind, string> = {
  // Forms slide in from the side, at full height, so the list stays in view behind them.
  drawer: "anim-drawer my-0 ml-auto mr-0 h-dvh max-h-none w-full max-w-2xl",
  wide: "anim-rise m-auto max-h-[92dvh] w-[94vw] max-w-5xl rounded-2xl",
  small: "anim-rise m-auto w-[92vw] max-w-md rounded-2xl",
};

export function Modal({ title, onClose, children, kind = "drawer" }: { title: string; onClose: () => void; children: ReactNode; kind?: ModalKind }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      className={cx("bg-white p-0 text-ink shadow-lift backdrop:bg-ink/45", modalShape[kind])}>
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-ink/12 bg-white px-5 py-3.5 sm:px-6">
          <h2 className="text-xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Închide" className="btn-icon"><X className="size-5" aria-hidden /></button>
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">{children}</div>
      </div>
    </dialog>
  );
}

/** Save and cancel, always within reach at the bottom of a form in a drawer. */
export function FormActions({ onCancel, busy }: { onCancel: () => void; busy?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-auto flex justify-end gap-3 border-t border-ink/12 bg-white px-5 py-3.5 sm:-mx-6 sm:-mb-6 sm:px-6">
      <button type="button" className="btn-secondary" onClick={onCancel}>Renunță</button>
      <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Se salvează…" : "Salvează"}</button>
    </div>
  );
}

interface Question { title: string; text?: string; action: string; danger?: boolean }
const ConfirmContext = createContext<(question: Question) => Promise<boolean>>(async () => false);
/** Asks before something that cannot be undone. Resolves to true only when the person confirms. */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<(Question & { answer: (ok: boolean) => void }) | null>(null);
  const ask = useCallback((question: Question) => new Promise<boolean>((resolve) => setOpen({ ...question, answer: (ok) => { setOpen(null); resolve(ok); } })), []);
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {open && (
        <Modal kind="small" title={open.title} onClose={() => open.answer(false)}>
          {open.text && <p className="mb-6 text-muted">{open.text}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" autoFocus onClick={() => open.answer(false)}>Renunță</button>
            <button type="button" className={open.danger ? "btn-danger" : "btn-primary"} onClick={() => open.answer(true)}>{open.action}</button>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function Empty({ icon: Glyph = Inbox, title, text, children }: { icon?: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-ink/6 text-muted"><Glyph className="size-6" aria-hidden /></span>
      <p className="mt-4 font-display text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-muted">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function PageTitle({ title, text, back, children }: { title: string; text?: string; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-2 flex w-fit items-center gap-1.5 text-sm font-semibold text-brand hover:underline"><ArrowLeft className="size-4" aria-hidden />{back.label}</Link>}
        <h1 className="text-3xl">{title}</h1>{text && <p className="mt-1.5 max-w-2xl text-muted">{text}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const badges: Record<string, [string, string, string]> = {
  Draft: ["Ciornă", "bg-ink/7", "bg-muted"], Published: ["Publicat", "bg-mint-soft", "bg-emerald-600"], Archived: ["Arhivat", "bg-peach-soft", "bg-orange-500"],
  Pending: ["În așteptare", "bg-butter-soft", "bg-amber-500"], Approved: ["Aprobat", "bg-mint-soft", "bg-emerald-600"], Rejected: ["Respins", "bg-pink-soft", "bg-rose-600"],
  Public: ["Publică", "bg-sky-soft", "bg-sky-600"], Staff: ["Doar personal", "bg-lavender-soft", "bg-indigo-500"], Restricted: ["Restricționată", "bg-pink-soft", "bg-rose-600"],
  Active: ["Activ", "bg-mint-soft", "bg-emerald-600"], Inactive: ["Dezactivat", "bg-ink/7", "bg-muted"],
};
export function Badge({ value }: { value: string }) {
  const [label, tone, dot] = badges[value] ?? [value, "bg-ink/7", "bg-muted"];
  return <Pill tone={tone} dot={dot}>{label}</Pill>;
}
export function Pill({ tone = "bg-ink/7", dot, children }: { tone?: string; dot?: string; children: ReactNode }) {
  return <span className={cx("inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-medium", tone)}>{dot && <span aria-hidden className={cx("size-1.5 rounded-full", dot)} />}{children}</span>;
}

export function Loading() {
  return <div className="space-y-3" role="status" aria-label="Se încarcă">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-14" />)}</div>;
}

export function ErrorNote({ error }: { error: unknown }) {
  return <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 font-medium text-rose-900">{error instanceof Error ? error.message : "A apărut o eroare."}</p>;
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <span className="text-sm text-muted">Pagina {page} din {totalPages}</span>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Înapoi</button>
        <button type="button" className="btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Înainte</button>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" className="mb-6 flex flex-wrap gap-x-6 border-b border-ink/12">
      {tabs.map(([key, label]) => (
        <button key={key} role="tab" type="button" aria-selected={value === key} onClick={() => onChange(key)}
          className={cx("-mb-px cursor-pointer border-b-2 py-2.5 font-semibold", value === key ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink")}>{label}</button>
      ))}
    </div>
  );
}
