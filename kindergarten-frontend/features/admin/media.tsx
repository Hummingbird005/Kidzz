"use client";
import { useQuery } from "@tanstack/react-query";
import { FileText, Upload, Video } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/format";
import { request } from "@/services/browser";
import type { Paged } from "@/types";
import { useAction, useCan, useToast } from "./context";
import type { MediaItem } from "./types";
import { Badge, ErrorNote, Loading, Modal, Pager } from "./ui";

const accept = { Image: "image/jpeg,image/png,image/webp", Video: "video/mp4,video/webm", Document: "application/pdf" };

/** Drag-and-drop upload. Files are sent one at a time so one bad file does not lose the rest. */
export function Uploader({ kind, onUploaded }: { kind?: MediaItem["kind"]; onUploaded?: (items: MediaItem[]) => void }) {
  const can = useCan();
  const act = useAction();
  const toast = useToast();
  const [progress, setProgress] = useState("");
  const [children, setChildren] = useState(true);
  const [over, setOver] = useState(false);

  const upload = async (files: File[]) => {
    if (!files.length || progress) return;
    const done: MediaItem[] = [];
    await act(async () => {
      for (const [i, file] of files.entries()) {
        setProgress(`Se încarcă ${i + 1} din ${files.length}: ${file.name}`);
        const form = new FormData();
        form.append("files", file);
        form.append("containsChildren", String(children));
        try {
          done.push(...(await request<MediaItem[]>("POST", "admin/media", form)));
        } catch (e) {
          const fields = (e as { fields?: Record<string, string[]> }).fields;
          toast(Object.values(fields ?? {}).flat().join(" ") || `${file.name}: ${(e as Error).message}`, true);
        }
      }
    });
    setProgress("");
    if (done.length) { toast(`Fișiere încărcate: ${done.length}. Așteaptă aprobarea.`); onUploaded?.(done); }
  };

  return (
    <div className="mb-5">
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void upload([...e.dataTransfer.files]); }}
        className={cx("flex cursor-pointer flex-col items-center gap-1 rounded-3xl border-2 border-dashed p-6 text-center", over ? "border-violet bg-lavender-soft" : "border-lavender bg-white")}>
        <Upload className="size-7 text-violet" aria-hidden />
        <span className="font-extrabold">{progress || "Trageți fișierele aici sau apăsați pentru a alege"}</span>
        <span className="text-xs text-muted">JPG, PNG, WEBP (15 MB) · MP4, WEBM (200 MB) · PDF (20 MB)</span>
        <input type="file" multiple className="sr-only" disabled={!!progress} accept={kind ? accept[kind] : Object.values(accept).join(",")}
          onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      {kind !== "Document" && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-violet" checked={children} disabled={!can("approve")} onChange={(e) => setChildren(e.target.checked)} />
          Fișierele pot surprinde copii (necesită consimțământ pentru publicare)
        </label>
      )}
    </div>
  );
}

export function Thumb({ item, className }: { item: MediaItem; className?: string }) {
  if (item.kind === "Image")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.thumbUrl} alt={item.altText || item.title} loading="lazy" className={cx("object-cover", className)} />;
  const Glyph = item.kind === "Video" ? Video : FileText;
  return <span className={cx("grid place-items-center bg-sky-soft", className)}><Glyph className="size-10 text-violet" aria-hidden /></span>;
}

export function useMedia(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return useQuery({ queryKey: ["media", query], queryFn: () => request<Paged<MediaItem>>("GET", `admin/media?${query}`) });
}

export function MediaPicker({ kind, multiple, onPick, onClose }:
  { kind: MediaItem["kind"]; multiple?: boolean; onPick: (items: MediaItem[]) => void; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const { data, error } = useMedia({ kind, page: String(page), pageSize: "18", search });
  const toggle = (item: MediaItem) => {
    if (!multiple) return onPick([item]);
    setSelected((s) => (s.some((x) => x.id === item.id) ? s.filter((x) => x.id !== item.id) : [...s, item]));
  };
  return (
    <Modal title="Bibliotecă media" onClose={onClose} wide>
      <Uploader kind={kind} onUploaded={(items) => (multiple ? setSelected((s) => [...s, ...items]) : onPick([items[0]]))} />
      <input type="search" className="input mb-4" placeholder="Caută după titlu…" aria-label="Caută în bibliotecă" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          {data.items.length === 0 && <p className="text-center text-muted">Nu există fișiere.</p>}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {data.items.map((m) => {
              const on = selected.some((x) => x.id === m.id);
              return (
                <li key={m.id}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(m)} className={cx("card w-full cursor-pointer overflow-hidden text-left", on && "ring-4 !ring-violet")}>
                    <Thumb item={m} className="aspect-square w-full" />
                    <span className="block truncate px-2 pt-1 text-xs font-bold">{m.title}</span>
                    <span className="block px-2 pb-2"><Badge value={m.approvalStatus} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Pager page={page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
      {multiple && (
        <div className="sticky bottom-0 mt-4 flex justify-end bg-cream py-2">
          <button type="button" className="btn-primary" disabled={!selected.length} onClick={() => onPick(selected)}>Adaugă ({selected.length})</button>
        </div>
      )}
    </Modal>
  );
}

/** Form control holding the id of one image or PDF. */
export function MediaField({ kind, value, onChange }: { kind: "Image" | "Document"; value: number | null; onChange: (v: number | null) => void }) {
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: ["media-item", value], enabled: !!value, queryFn: () => request<MediaItem>("GET", `admin/media/${value}`),
  });
  return (
    <div className="flex items-center gap-3">
      {value && data ? <Thumb item={data} className="size-20 rounded-2xl" /> : <span className="grid size-20 place-items-center rounded-2xl bg-ink/5 text-xs text-muted">{value ? "…" : "Niciunul"}</span>}
      <div className="space-y-1">
        {value && data && <p className="text-sm font-bold">{data.title} <Badge value={data.approvalStatus} /></p>}
        <div className="flex gap-2">
          <button type="button" className="btn-secondary btn-sm" onClick={() => setOpen(true)}>Alege</button>
          {!!value && <button type="button" className="btn-secondary btn-sm" onClick={() => onChange(null)}>Elimină</button>}
        </div>
      </div>
      {open && <MediaPicker kind={kind} onClose={() => setOpen(false)} onPick={([m]) => { onChange(m.id); setOpen(false); }} />}
    </div>
  );
}
