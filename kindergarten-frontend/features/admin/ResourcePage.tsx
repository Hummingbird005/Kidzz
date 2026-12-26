"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useDeferredValue, useState, type ReactNode } from "react";
import { request } from "@/services/browser";
import type { Paged } from "@/types";
import { useAction, useCan } from "./context";
import type { Field } from "./fields";
import { ResourceForm } from "./ResourceForm";
import type { Row } from "./types";
import { ErrorNote, Loading, Modal, PageTitle, Pager } from "./ui";

export interface Column { label: string; render: (row: Row) => ReactNode; sort?: string }

export interface ResourceProps {
  title: string;
  text?: string;
  endpoint: string;
  singular: string;
  columns: Column[];
  fields: Field[];
  /** fixed values merged into every save (e.g. the parent id) */
  extra?: Record<string, unknown>;
  params?: Record<string, string>;
  /** filter by publication state */
  statusFilter?: boolean;
  rowActions?: (row: Row) => ReactNode;
  /** enables up/down buttons; receives the ids in their new order */
  onReorder?: (ids: number[]) => Promise<unknown>;
}

/** Searchable, paged table with create, edit and delete for one API resource. */
export function ResourcePage(p: ResourceProps) {
  const can = useCan();
  const act = useAction();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("");
  const [editing, setEditing] = useState<Partial<Row> | null>(null);
  const term = useDeferredValue(search);
  const query = new URLSearchParams({ page: String(page), pageSize: p.onReorder ? "100" : "15", search: term, status, sort, ...p.params }).toString();
  const { data, error } = useQuery({ queryKey: [p.endpoint, query], queryFn: () => request<Paged<Row>>("GET", `admin/${p.endpoint}?${query}`) });

  const remove = (row: Row) => {
    if (window.confirm("Ștergeți definitiv acest element?")) void act(() => request("DELETE", `admin/${p.endpoint}/${row.id}`), "Elementul a fost șters.");
  };
  const move = (index: number, by: number) => {
    const ids = data!.items.map((x) => x.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    void act(() => p.onReorder!(ids));
  };

  return (
    <>
      <PageTitle title={p.title} text={p.text}>
        <button type="button" className="btn-primary" onClick={() => setEditing({})}><Plus className="size-4" aria-hidden />Adaugă {p.singular}</button>
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-3">
        <input type="search" className="input max-w-xs" placeholder="Caută…" aria-label="Caută" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {p.statusFilter && (
          <select className="input max-w-44" aria-label="Filtrează după stare" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Toate stările</option><option value="Draft">Ciorne</option><option value="Published">Publicate</option><option value="Archived">Arhivate</option>
          </select>
        )}
      </div>

      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/10 bg-lavender-soft">
                <tr>
                  {p.columns.map((c) => (
                    <th key={c.label} scope="col" className="px-4 py-3 font-extrabold">
                      {c.sort ? <button type="button" className="cursor-pointer" onClick={() => setSort(sort === c.sort ? `-${c.sort}` : c.sort!)}>{c.label} {sort === c.sort ? "↑" : sort === `-${c.sort}` ? "↓" : "↕"}</button> : c.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right font-extrabold">Acțiuni</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length === 0 && <tr><td colSpan={p.columns.length + 1} className="px-4 py-10 text-center text-muted">Nu există elemente.</td></tr>}
                {data.items.map((row, i) => (
                  <tr key={row.id} className="border-b border-ink/5 last:border-0 hover:bg-cream">
                    {p.columns.map((c) => <td key={c.label} className="px-4 py-3 align-middle">{c.render(row)}</td>)}
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        {p.onReorder && !term && (
                          <>
                            <button type="button" className="btn-secondary btn-sm !px-2" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Mută mai sus"><ArrowUp className="size-4" aria-hidden /></button>
                            <button type="button" className="btn-secondary btn-sm !px-2" disabled={i === data.items.length - 1} onClick={() => move(i, 1)} aria-label="Mută mai jos"><ArrowDown className="size-4" aria-hidden /></button>
                          </>
                        )}
                        {p.rowActions?.(row)}
                        <button type="button" className="btn-secondary btn-sm !px-2.5" onClick={() => setEditing(row)} aria-label="Modifică"><Pencil className="size-4" aria-hidden /></button>
                        {can("delete") && <button type="button" className="btn-secondary btn-sm !px-2.5 !text-rose-700" onClick={() => remove(row)} aria-label="Șterge"><Trash2 className="size-4" aria-hidden /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}

      {editing && (
        <Modal title={`${editing.id ? "Modifică" : "Adaugă"} ${p.singular}`} onClose={() => setEditing(null)}>
          <ResourceForm endpoint={p.endpoint} fields={p.fields} row={editing} extra={p.extra} onDone={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
