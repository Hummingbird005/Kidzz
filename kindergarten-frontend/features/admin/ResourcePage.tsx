"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChevronsUpDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from "react";
import { plural } from "@/lib/format";
import { request } from "@/services/browser";
import type { Paged } from "@/types";
import { useAction, useCan } from "./context";
import type { Field } from "./fields";
import { ResourceForm } from "./ResourceForm";
import type { Row } from "./types";
import { Empty, ErrorNote, Loading, Modal, PageTitle, Pager, useConfirm } from "./ui";

export interface Column { label: string; render: (row: Row) => ReactNode; sort?: string }

export interface ResourceProps {
  title: string;
  text?: string;
  tabs?: ReactNode;
  back?: { href: string; label: string };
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
  /** the first column already links to a page of its own */
  linked?: boolean;
  /** enables up/down buttons; receives the ids in their new order */
  onReorder?: (ids: number[]) => Promise<unknown>;
}

const nameOf = (row: Row): string => row.title ?? row.name ?? row.fullName ?? row.childReference ?? "elementul";

/** Searchable, paged table with create, edit and delete for one API resource. */
export function ResourcePage(p: ResourceProps) {
  const can = useCan();
  const act = useAction();
  const confirm = useConfirm();
  const dirty = useRef(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("");
  const [editing, setEditing] = useState<Partial<Row> | null>(null);
  const term = useDeferredValue(search);
  const query = new URLSearchParams({ page: String(page), pageSize: p.onReorder ? "100" : "15", search: term, status, sort, ...p.params }).toString();
  const { data, error } = useQuery({ queryKey: [p.endpoint, query], queryFn: () => request<Paged<Row>>("GET", `admin/${p.endpoint}?${query}`) });

  // "?nou" in the address opens a new form, for shortcuts from other pages; other parameters fill in its fields.
  useEffect(() => {
    const { nou, id: _, ...preset } = Object.fromEntries(new URLSearchParams(window.location.search));
    if (nou !== undefined) setEditing(preset);
  }, []);

  const close = async () => {
    if (!dirty.current || (await confirm({ title: "Renunțați la modificări?", text: "Ce ați completat și nu ați salvat se va pierde.", action: "Renunță la modificări", danger: true }))) setEditing(null);
  };
  const remove = async (row: Row) => {
    if (await confirm({ title: `Ștergeți „${nameOf(row)}”?`, text: "Ștergerea este definitivă.", action: "Șterge", danger: true })) void act(() => request("DELETE", `admin/${p.endpoint}/${row.id}`), "Elementul a fost șters.");
  };
  const move = (index: number, by: number) => {
    const ids = data!.items.map((x) => x.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    void act(() => p.onReorder!(ids));
  };

  return (
    <>
      <PageTitle title={p.title} text={p.text} back={p.back}>
        <button type="button" className="btn-primary" onClick={() => setEditing({})}><Plus className="size-4" aria-hidden />Adaugă {p.singular}</button>
      </PageTitle>
      {p.tabs}
      <div className="card">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink/12 p-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input type="search" className="input !pl-9" placeholder="Caută…" aria-label="Caută" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          {p.statusFilter && (
            <select className="input !w-auto" aria-label="Filtrează după stare" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Toate stările</option><option value="Draft">Ciorne</option><option value="Published">Publicate</option><option value="Archived">Arhivate</option>
            </select>
          )}
          {data && data.total > 0 && <p className="ml-auto text-sm text-muted">{plural(data.total, "rezultat", "rezultate")}</p>}
        </div>
        {error ? <div className="p-4"><ErrorNote error={error} /></div> : !data ? <div className="p-4"><Loading /></div> : data.items.length === 0 ? (
          term || status ? <Empty icon={Search} title="Niciun rezultat" text="Încercați alt cuvânt sau altă stare." />
            : <Empty title="Nu există încă nimic aici" text={`Începeți cu butonul „Adaugă ${p.singular}”.`} />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                {p.columns.map((c) => (
                  <th key={c.label} scope="col" aria-sort={sort === c.sort && c.sort ? "ascending" : sort === `-${c.sort}` ? "descending" : undefined}>
                    {c.sort ? (
                      <button type="button" className="flex cursor-pointer items-center gap-1 hover:text-ink" onClick={() => setSort(sort === c.sort ? `-${c.sort}` : c.sort!)}>
                        {c.label}{sort === c.sort ? <ArrowUp className="size-3.5" aria-hidden /> : sort === `-${c.sort}` ? <ArrowDown className="size-3.5" aria-hidden /> : <ChevronsUpDown className="size-3.5 opacity-60" aria-hidden />}
                      </button>
                    ) : c.label}
                  </th>
                ))}
                <th scope="col"><span className="sr-only">Acțiuni</span></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row, i) => (
                <tr key={row.id}>
                  {p.columns.map((c, n) => (
                    <td key={c.label} data-label={c.label}>
                      {/* The first column opens the row, unless it already links to a page of its own. */}
                      {n === 0 && !p.linked ? <button type="button" className="cursor-pointer text-left hover:underline" onClick={() => setEditing(row)}>{c.render(row)}</button> : c.render(row)}
                    </td>
                  ))}
                  <td>
                    <div className="flex flex-1 items-center gap-0.5 md:justify-end">
                      {p.rowActions?.(row)}
                      {p.onReorder && !term && (
                        <>
                          <button type="button" className="btn-icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Mută mai sus" title="Mută mai sus"><ArrowUp className="size-4" aria-hidden /></button>
                          <button type="button" className="btn-icon" disabled={i === data.items.length - 1} onClick={() => move(i, 1)} aria-label="Mută mai jos" title="Mută mai jos"><ArrowDown className="size-4" aria-hidden /></button>
                        </>
                      )}
                      <button type="button" className="btn-icon" onClick={() => setEditing(row)} aria-label={`Modifică ${nameOf(row)}`} title="Modifică"><Pencil className="size-4" aria-hidden /></button>
                      {can("delete") && <button type="button" className="btn-icon hover:!bg-rose-50 hover:!text-rose-700" onClick={() => remove(row)} aria-label={`Șterge ${nameOf(row)}`} title="Șterge"><Trash2 className="size-4" aria-hidden /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}

      {editing && (
        <Modal title={`${editing.id ? "Modifică" : "Adaugă"} ${p.singular}`} onClose={close}>
          <ResourceForm endpoint={p.endpoint} fields={p.fields} row={editing} extra={p.extra} dirty={dirty} onCancel={close} onDone={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
