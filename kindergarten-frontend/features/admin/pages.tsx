"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cx, formatStamp } from "@/lib/format";
import { request } from "@/services/browser";
import type { Paged, Video } from "@/types";
import { useAction, useCan, useLookups, useMe, useToast } from "./context";
import { MediaPicker, Thumb, Uploader, useMedia } from "./media";
import { Consents } from "./modules";
import type { MediaItem, Row } from "./types";
import { Badge, ErrorNote, Loading, Modal, PageTitle, Pager, Tabs } from "./ui";

interface Dashboard {
  groups: number; galleries: number; photos: number; videos: number; announcements: number; events: number; pendingMedia: number; unreadMessages: number;
  publishedPerMonth: { month: string; count: number }[];
  recentContent: { type: string; title: string; publishedAt: string; id: number }[];
  recentActivity: Activity[];
}
interface Activity { id: number; timestamp: string; userName: string | null; action: string; entityType: string; entityId: string | null; details: string | null }
const actions: Record<string, string> = { create: "a creat", update: "a modificat", delete: "a șters", login: "s-a autentificat", "login-failed": "autentificare eșuată" };

export function DashboardPage() {
  const me = useMe();
  const can = useCan();
  const { data: d, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => request<Dashboard>("GET", "admin/dashboard") });
  if (error) return <ErrorNote error={error} />;
  if (!d) return <Loading />;
  const max = Math.max(1, ...d.publishedPerMonth.map((m) => m.count));
  const stats: [string, number, string, string][] = [
    ["Grupe", d.groups, "bg-butter-soft", "/admin/grupe"], ["Galerii", d.galleries, "bg-pink-soft", "/admin/galerii"],
    ["Fotografii", d.photos, "bg-sky-soft", "/admin/media"], ["Videoclipuri", d.videos, "bg-lavender-soft", "/admin/media"],
    ["Anunțuri", d.announcements, "bg-peach-soft", "/admin/anunturi"], ["Evenimente", d.events, "bg-mint-soft", "/admin/evenimente"],
  ];
  return (
    <>
      <PageTitle title={`Bună, ${me.displayName}!`} text="Privire de ansamblu asupra conținutului." />
      {(d.pendingMedia > 0 || d.unreadMessages > 0) && (
        <div className="mb-5 flex flex-wrap gap-3">
          {d.pendingMedia > 0 && <Link href="/admin/media" className="rounded-2xl bg-butter px-4 py-3 font-extrabold">{d.pendingMedia} fișiere așteaptă aprobarea →</Link>}
          {d.unreadMessages > 0 && <Link href="/admin/mesaje" className="rounded-2xl bg-pink px-4 py-3 font-extrabold">{d.unreadMessages} mesaje necitite →</Link>}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(([label, value, tone, href]) => (
          <li key={label}><Link href={href} className={cx("block rounded-3xl p-5 transition hover:-translate-y-1 hover:shadow-soft", tone)}>
            <span className="block font-display text-4xl font-extrabold">{value}</span><span className="text-sm font-bold text-muted">{label}</span>
          </Link></li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 text-lg">Conținut publicat în ultimele 6 luni</h2>
          <ul className="flex h-44 items-end gap-3" aria-label="Elemente publicate pe lună">
            {d.publishedPerMonth.map((m) => (
              <li key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-extrabold">{m.count}</span>
                <span className="w-full max-w-10 rounded-t-lg bg-violet" style={{ height: `${(m.count / max) * 75}%`, minHeight: 2 }} />
                <span className="text-xs text-muted">{m.month.slice(5)}.{m.month.slice(2, 4)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-lg">Publicate recent</h2>
          <ul className="divide-y divide-ink/5 text-sm">
            {d.recentContent.length === 0 && <li className="text-muted">Nimic publicat încă.</li>}
            {d.recentContent.map((r) => <li key={`${r.type}${r.id}`} className="flex justify-between gap-3 py-2"><span className="truncate"><span className="font-bold text-violet">{r.type}</span> · {r.title}</span><span className="shrink-0 text-muted">{formatStamp(r.publishedAt)}</span></li>)}
          </ul>
        </section>
      </div>
      {can("audit") && (
        <section className="card mt-6 p-5">
          <h2 className="mb-3 text-lg">Ultimele activități administrative</h2>
          <ul className="divide-y divide-ink/5 text-sm">
            {d.recentActivity.map((a) => <li key={a.id} className="flex justify-between gap-3 py-2"><span><strong>{a.userName ?? "—"}</strong> {actions[a.action] ?? a.action} ({a.entityType}{a.entityId ? ` #${a.entityId.slice(0, 8)}` : ""})</span><span className="shrink-0 text-muted">{formatStamp(a.timestamp)}</span></li>)}
          </ul>
        </section>
      )}
    </>
  );
}

function MediaEditor({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const can = useCan();
  const act = useAction();
  const { data: lookups } = useLookups();
  const [form, setForm] = useState({ title: item.title, altText: item.altText, containsChildren: item.containsChildren, consentIds: item.consentIds });
  return (
    <Modal title="Detalii fișier" onClose={onClose}>
      {item.kind === "Image" ? <Thumb item={item} className="mb-4 max-h-64 w-full rounded-2xl !object-contain" />
        : <a href={item.url} target="_blank" rel="noopener" className="btn-secondary mb-4">Deschide fișierul</a>}
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await act(() => request("PUT", `admin/media/${item.id}`, form), "Salvat.")) onClose(); }}>
        <label className="block"><span className="label">Titlu</span><input className="input" required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="block"><span className="label">Text alternativ (descriere pentru cititoare de ecran, fără nume de copii)</span>
          <input className="input" maxLength={300} value={form.altText} onChange={(e) => setForm({ ...form, altText: e.target.value })} /></label>
        {item.kind !== "Document" && (
          <fieldset disabled={!can("approve")} className="space-y-3 rounded-2xl bg-butter-soft p-4">
            <legend className="sr-only">Consimțământ</legend>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" className="size-5 accent-violet" checked={form.containsChildren} onChange={(e) => setForm({ ...form, containsChildren: e.target.checked })} />Apar copii în acest fișier</label>
            {form.containsChildren && (
              <div>
                <p className="label">Consimțămintele tuturor copiilor care apar</p>
                <div className="max-h-44 space-y-1 overflow-y-auto">
                  {lookups?.consents.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-violet" checked={form.consentIds.includes(c.id)}
                      onChange={(e) => setForm({ ...form, consentIds: e.target.checked ? [...form.consentIds, c.id] : form.consentIds.filter((x) => x !== c.id) })} />{c.name}</label>
                  ))}
                  {lookups && lookups.consents.length === 0 && <p className="text-sm text-muted">{can("approve") ? "Adăugați consimțăminte în fila „Consimțăminte”." : "Doar administratorii gestionează consimțămintele."}</p>}
                </div>
              </div>
            )}
          </fieldset>
        )}
        <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={onClose}>Renunță</button><button type="submit" className="btn-primary">Salvează</button></div>
      </form>
    </Modal>
  );
}

export function MediaLibraryPage() {
  const can = useCan();
  const act = useAction();
  const [tab, setTab] = useState("files");
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("");
  const [approval, setApproval] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const { data, error } = useMedia({ page: String(page), pageSize: "24", ...(kind && { kind }), ...(approval && { approval }) });

  const setStatus = async (status: string) => {
    if (await act(() => request("POST", "admin/media/approval", { ids: selected, status }), "Starea a fost actualizată.")) setSelected([]);
  };
  const remove = async () => {
    if (!window.confirm(`Ștergeți definitiv ${selected.length} fișiere? Vor dispărea din toate paginile.`)) return;
    if (await act(async () => { for (const id of selected) await request("DELETE", `admin/media/${id}`); }, "Fișierele au fost șterse.")) setSelected([]);
  };

  return (
    <>
      {can("approve") && <Tabs tabs={[["files", "Fotografii și videoclipuri"], ["consents", "Consimțăminte"]]} value={tab} onChange={setTab} />}
      {tab === "consents" ? <Consents /> : (
        <>
          <PageTitle title="Fotografii și videoclipuri" text="Fișierele noi sunt în așteptare. Publicarea necesită aprobare și, dacă apar copii, consimțământ valabil pentru fiecare." />
          <Uploader />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select className="input max-w-44" aria-label="Tip" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}><option value="">Toate tipurile</option><option value="Image">Fotografii</option><option value="Video">Videoclipuri</option><option value="Document">PDF</option></select>
            <select className="input max-w-44" aria-label="Aprobare" value={approval} onChange={(e) => { setApproval(e.target.value); setPage(1); }}><option value="">Orice stare</option><option value="Pending">În așteptare</option><option value="Approved">Aprobate</option><option value="Rejected">Respinse</option></select>
            {selected.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Acțiuni pentru selecție">
                <span className="text-sm font-extrabold">{selected.length} selectate</span>
                {can("approve") && <><button type="button" className="btn-primary btn-sm" onClick={() => setStatus("Approved")}><Check className="size-4" aria-hidden />Aprobă</button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => setStatus("Rejected")}>Respinge</button></>}
                {can("delete") && <button type="button" className="btn-danger btn-sm" onClick={remove}><Trash2 className="size-4" aria-hidden />Șterge</button>}
              </div>
            )}
          </div>
          {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
            <>
              {data.items.length === 0 && <p className="card p-8 text-center text-muted">Nu există fișiere.</p>}
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
                {data.items.map((m) => (
                  <li key={m.id} className={cx("card overflow-hidden", selected.includes(m.id) && "ring-4 !ring-violet")}>
                    <div className="relative">
                      <button type="button" className="block w-full cursor-pointer" onClick={() => setEditing(m)} aria-label={`Detalii ${m.title}`}><Thumb item={m} className="aspect-square w-full" /></button>
                      <input type="checkbox" aria-label={`Selectează ${m.title}`} className="absolute left-2 top-2 size-5 accent-violet" checked={selected.includes(m.id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, m.id] : selected.filter((x) => x !== m.id))} />
                    </div>
                    <div className="space-y-1 p-2 text-xs">
                      <p className="truncate font-bold">{m.title}</p>
                      <p className="flex flex-wrap gap-1"><Badge value={m.approvalStatus} />
                        <span className={cx("rounded-full px-2 py-0.5 font-extrabold", m.cleared ? "bg-mint" : "bg-pink")}>{m.cleared ? "Publicabil" : "Blocat"}</span></p>
                    </div>
                  </li>
                ))}
              </ul>
              <Pager page={page} totalPages={data.totalPages} onPage={(p) => { setPage(p); setSelected([]); }} />
            </>
          )}
          {editing && <MediaEditor item={editing} onClose={() => setEditing(null)} />}
        </>
      )}
    </>
  );
}

interface GalleryContent {
  images: { id: number; mediaId: number; caption: string; image: { thumbUrl: string; alt: string }; cleared: boolean }[];
  videos: (Video & { cleared: boolean })[];
}

export function GalleryMediaPage({ id }: { id: number }) {
  const act = useAction();
  const can = useCan();
  const toast = useToast();
  const [picker, setPicker] = useState<"Image" | "Video" | null>(null);
  const [video, setVideo] = useState({ title: "", url: "" });
  const [dragged, setDragged] = useState<number | null>(null);
  const gallery = useQuery({ queryKey: ["gallery", id], queryFn: () => request<Row>("GET", `admin/galleries/${id}`) });
  const content = useQuery({ queryKey: ["gallery-content", id], queryFn: () => request<GalleryContent>("GET", `admin/galleries/${id}/media`) });
  if (gallery.error || content.error) return <ErrorNote error={gallery.error ?? content.error} />;
  if (!gallery.data || !content.data) return <Loading />;
  const g = gallery.data;
  const { images, videos } = content.data;
  const base = `admin/galleries/${id}`;

  const order = (from: number, to: number) => {
    if (from === to || to < 0 || to >= images.length) return;
    const ids = images.map((i) => i.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    void act(() => request("PUT", `${base}/media/order`, ids));
  };
  const setCover = (mediaId: number) => act(() => request("PUT", base, {
    title: g.title, slug: g.slug, description: g.description, category: g.category, visibility: g.visibility,
    groupId: g.groupId, coverImageId: mediaId, status: g.status, publishedAt: g.publishedAt,
  }), "Coperta a fost schimbată.");
  const addVideo = async (body: { title: string; externalUrl?: string; mediaId?: number }) => {
    if (await act(() => request("POST", `${base}/videos`, body), "Videoclip adăugat.")) setVideo({ title: "", url: "" });
  };

  return (
    <>
      <Link href="/admin/galerii" className="mb-3 inline-block font-bold text-violet underline">← Înapoi la galerii</Link>
      <PageTitle title={g.title} text="Trageți fotografiile pentru a le reordona, sau folosiți săgețile.">
        <Badge value={g.status} /><Badge value={g.visibility} />
        <button type="button" className="btn-primary" onClick={() => setPicker("Image")}><ImagePlus className="size-4" aria-hidden />Adaugă fotografii</button>
      </PageTitle>

      {images.length === 0 && <p className="card p-8 text-center text-muted">Galeria nu are încă fotografii.</p>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
        {images.map((item, i) => (
          <li key={item.id} draggable onDragStart={() => setDragged(i)} onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragged !== null) order(dragged, i); setDragged(null); }} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image.thumbUrl} alt={item.image.alt || `Fotografia ${i + 1}`} className="aspect-square w-full cursor-move object-cover" />
            <div className="space-y-2 p-2">
              <span className={cx("inline-block rounded-full px-2 py-0.5 text-xs font-extrabold", item.cleared ? "bg-mint" : "bg-pink")}>{item.cleared ? "Publicabilă" : "Blocată: aprobare/consimțământ"}</span>
              <input key={item.caption} className="input !rounded-xl !px-2 !py-1 text-sm" aria-label="Legendă" placeholder="Legendă" maxLength={300} defaultValue={item.caption}
                onBlur={(e) => e.target.value !== item.caption && void act(() => request("PUT", `${base}/media/${item.id}`, { caption: e.target.value }), "Legenda a fost salvată.")} />
              <div className="flex justify-between gap-1">
                <button type="button" className="btn-secondary btn-sm !px-2" disabled={i === 0} onClick={() => order(i, i - 1)} aria-label="Mută înainte"><ArrowLeft className="size-4" aria-hidden /></button>
                <button type="button" className={cx("btn-secondary btn-sm !px-2", g.coverImageId === item.mediaId && "!bg-butter")} onClick={() => setCover(item.mediaId)} aria-label="Setează ca imagine de copertă" aria-pressed={g.coverImageId === item.mediaId}><Star className="size-4" aria-hidden /></button>
                <button type="button" className="btn-secondary btn-sm !px-2 !text-rose-700" onClick={() => act(() => request("DELETE", `${base}/media/${item.id}`), "Fotografia a fost scoasă din galerie.")} aria-label="Scoate din galerie"><Trash2 className="size-4" aria-hidden /></button>
                <button type="button" className="btn-secondary btn-sm !px-2" disabled={i === images.length - 1} onClick={() => order(i, i + 1)} aria-label="Mută înapoi"><ArrowRight className="size-4" aria-hidden /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {can("approve") && images.some((i) => !i.cleared) && (
        <button type="button" className="btn-secondary mt-4" onClick={async () => {
          if (await act(() => request("POST", "admin/media/approval", { ids: images.map((i) => i.mediaId), status: "Approved" })))
            toast("Aprobate. Fotografiile cu copii mai au nevoie de consimțăminte (modulul Fotografii și videoclipuri).");
        }}><Check className="size-4" aria-hidden />Aprobă toate fotografiile din galerie</button>
      )}

      <section className="card mt-8 p-5">
        <h2 className="mb-3 text-xl">Videoclipuri</h2>
        <ul className="mb-4 divide-y divide-ink/5">
          {videos.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><strong>{v.title}</strong> <span className="text-sm text-muted">{v.provider === "File" ? "fișier încărcat" : v.provider}</span> {!v.cleared && <span className="rounded-full bg-pink px-2 text-xs font-extrabold">Blocat</span>}</span>
              <button type="button" className="btn-secondary btn-sm !text-rose-700" onClick={() => act(() => request("DELETE", `${base}/videos/${v.id}`), "Videoclip scos.")}>Scoate</button>
            </li>
          ))}
        </ul>
        <form className="grid gap-3 md:grid-cols-[1fr_1.5fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); void addVideo({ title: video.title, externalUrl: video.url }); }}>
          <input className="input" placeholder="Titlul videoclipului" aria-label="Titlul videoclipului" required maxLength={200} value={video.title} onChange={(e) => setVideo({ ...video, title: e.target.value })} />
          <input className="input" type="url" placeholder="Link YouTube sau Vimeo" aria-label="Link video" value={video.url} onChange={(e) => setVideo({ ...video, url: e.target.value })} />
          <button type="submit" className="btn-primary" disabled={!video.url}>Adaugă link</button>
          <button type="button" className="btn-secondary" disabled={!video.title.trim()} title="Completați mai întâi titlul" onClick={() => setPicker("Video")}>Încarcă fișier</button>
        </form>
      </section>

      {picker && (
        <MediaPicker kind={picker} multiple={picker === "Image"} onClose={() => setPicker(null)}
          onPick={async (items) => {
            setPicker(null);
            if (picker === "Image") await act(() => request("POST", `${base}/media`, items.map((m) => m.id)), "Fotografiile au fost adăugate.");
            else await addVideo({ title: video.title, mediaId: items[0].id });
          }} />
      )}
    </>
  );
}

interface Message { id: number; name: string; email: string; phone: string | null; message: string; isHandled: boolean; createdAt: string }

export function MessagesPage() {
  const can = useCan();
  const act = useAction();
  const [page, setPage] = useState(1);
  const { data, error } = useQuery({ queryKey: ["messages", page], queryFn: () => request<Paged<Message>>("GET", `admin/messages?page=${page}`) });
  return (
    <>
      <PageTitle title="Mesaje de contact" text="Mesajele se șterg automat după perioada de retenție configurată." />
      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          {data.items.length === 0 && <p className="card p-8 text-center text-muted">Nu există mesaje.</p>}
          <ul className="space-y-3">
            {data.items.map((m) => (
              <li key={m.id} className={cx("card p-5", m.isHandled && "opacity-60")}>
                <p className="flex flex-wrap justify-between gap-2"><strong>{m.name}</strong><span className="text-sm text-muted">{formatStamp(m.createdAt)}</span></p>
                <p className="text-sm"><a className="text-violet underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
                <p className="mt-2 whitespace-pre-line">{m.message}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => act(() => request("PUT", `admin/messages/${m.id}/handled?value=${!m.isHandled}`))}>{m.isHandled ? "Marchează necitit" : "Marchează rezolvat"}</button>
                  {can("delete") && <button type="button" className="btn-secondary btn-sm !text-rose-700" onClick={() => window.confirm("Ștergeți mesajul?") && act(() => request("DELETE", `admin/messages/${m.id}`), "Mesaj șters.")}>Șterge</button>}
                </div>
              </li>
            ))}
          </ul>
          <Pager page={page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}

export function AuditPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, error } = useQuery({ queryKey: ["audit", page, search], queryFn: () => request<Paged<Activity>>("GET", `admin/audit?${new URLSearchParams({ page: String(page), pageSize: "30", search })}`) });
  return (
    <>
      <PageTitle title="Audit și activitate" text="Se înregistrează cine, ce și când, fără valorile datelor personale." />
      <input type="search" className="input mb-4 max-w-xs" aria-label="Caută în jurnal" placeholder="Utilizator, entitate, acțiune…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-lavender-soft"><tr>{["Data", "Utilizator", "Acțiune", "Entitate", "ID", "Câmpuri"].map((h) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr></thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id} className="border-t border-ink/5">
                    <td className="whitespace-nowrap px-4 py-2">{formatStamp(a.timestamp)}</td><td className="px-4 py-2">{a.userName ?? "—"}</td>
                    <td className="px-4 py-2">{actions[a.action] ?? a.action}</td><td className="px-4 py-2">{a.entityType}</td>
                    <td className="px-4 py-2 font-mono text-xs">{a.entityId?.slice(0, 12)}</td><td className="px-4 py-2 text-muted">{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </>
  );
}
