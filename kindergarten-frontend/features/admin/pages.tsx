"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Mail, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cx, formatStamp } from "@/lib/format";
import { request } from "@/services/browser";
import type { Paged, Video } from "@/types";
import { useAction, useCan, useLookups, useMe, useToast } from "./context";
import { MediaPicker, Thumb, Uploader, useMedia } from "./media";
import { Consents } from "./modules";
import type { MediaItem, Row } from "./types";
import { Badge, Empty, ErrorNote, FormActions, Loading, Modal, PageTitle, Pager, Pill, Tabs, useConfirm } from "./ui";

interface Dashboard {
  groups: number; galleries: number; photos: number; videos: number; announcements: number; events: number; pendingMedia: number; unreadMessages: number;
  publishedPerMonth: { month: string; count: number }[];
  recentContent: { type: string; title: string; publishedAt: string; id: number }[];
  recentActivity: Activity[];
}
interface Activity { id: number; timestamp: string; userName: string | null; action: string; entityType: string; entityId: string | null; details: string | null }
const actions: Record<string, string> = { create: "a creat", update: "a modificat", delete: "a șters", login: "s-a autentificat", "login-failed": "autentificare eșuată" };
const entities: Record<string, string> = {
  Announcement: "anunț", ApplicationUser: "cont", ContactMessage: "mesaj", DailySchedule: "orar", Document: "document", EducationalActivity: "activitate educațională",
  EducationalCategory: "domeniu", EducationalProgram: "program educațional", Educator: "personal", Event: "eveniment", Gallery: "galerie", GalleryImage: "fotografie în galerie",
  GalleryVideo: "video în galerie", Group: "grupă", GroupEducator: "personalul grupei", MediaAsset: "fișier media", MediaConsent: "consimțământ", ScheduleActivity: "activitate din orar", SiteSetting: "configurare",
};
const isLogin = (a: Activity) => a.action.startsWith("login");

export function DashboardPage() {
  const me = useMe();
  const can = useCan();
  const { data: d, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => request<Dashboard>("GET", "admin/dashboard") });
  if (error) return <ErrorNote error={error} />;
  if (!d) return <Loading />;
  const max = Math.max(1, ...d.publishedPerMonth.map((m) => m.count));
  const stats: [string, number, string][] = [
    ["Grupe", d.groups, "/admin/grupe"], ["Galerii", d.galleries, "/admin/galerii"], ["Fotografii", d.photos, "/admin/media"],
    ["Videoclipuri", d.videos, "/admin/media"], ["Anunțuri", d.announcements, "/admin/anunturi"], ["Evenimente", d.events, "/admin/evenimente"],
  ];
  const tasks = [
    d.pendingMedia > 0 && { href: "/admin/media", icon: ImagePlus, text: d.pendingMedia === 1 ? "1 fișier așteaptă aprobarea" : `${d.pendingMedia} fișiere așteaptă aprobarea` },
    d.unreadMessages > 0 && can("settings") && { href: "/admin/mesaje", icon: Mail, text: d.unreadMessages === 1 ? "1 mesaj nerezolvat" : `${d.unreadMessages} mesaje nerezolvate` },
  ].filter((t) => !!t);
  const shortcuts = ([["announcements", "Anunț nou", "/admin/anunturi?nou"], ["events", "Eveniment nou", "/admin/evenimente?nou"], ["galleries", "Galerie nouă", "/admin/galerii?nou"]] as const).filter(([permission]) => can(permission));
  return (
    <>
      <PageTitle title={`Bună, ${me.displayName}!`} text={tasks.length ? "Iată ce are nevoie de atenție." : "Totul este la zi."}>
        {shortcuts.map(([, label, href], i) => <Link key={href} href={href} className={i === 0 ? "btn-primary" : "btn-secondary"}><Plus className="size-4" aria-hidden />{label}</Link>)}
      </PageTitle>
      {tasks.length > 0 && (
        <ul className="mb-6 grid gap-3 sm:grid-cols-2">
          {tasks.map(({ href, icon: Glyph, text }) => (
            <li key={href}><Link href={href} className="group flex items-center gap-4 rounded-xl bg-butter p-4 font-semibold"><Glyph className="size-5 shrink-0" aria-hidden /><span className="flex-1">{text}</span><ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>
          ))}
        </ul>
      )}
      <ul className="card grid grid-cols-2 overflow-hidden sm:grid-cols-3 xl:grid-cols-6" aria-label="Conținutul site-ului">
        {stats.map(([label, value, href]) => (
          <li key={label} className="-mb-px -mr-px border-b border-r border-ink/12"><Link href={href} className="block px-5 py-4 hover:bg-[#fafbfd]">
            <span className="block text-sm text-muted">{label}</span><span className="block font-display text-3xl font-bold tabular-nums">{value}</span>
          </Link></li>
        ))}
      </ul>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <section className="card flex flex-col p-5">
          <h2 className="text-lg">Publicate pe lună</h2>
          <ul className="mt-4 flex min-h-44 flex-1 items-end gap-3" aria-label="Elemente publicate pe lună">
            {d.publishedPerMonth.map((m) => (
              <li key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                {m.count > 0 && <span className="text-sm font-semibold tabular-nums">{m.count}</span>}
                <span className={cx("w-full max-w-10 rounded-t-md", m.count ? "bg-brand" : "bg-ink/15")} style={{ height: `${(m.count / max) * 70}%`, minHeight: 2 }} />
                <span className="text-[13px] text-muted"><span className="sr-only">{m.count} în </span>{monthName(m.month)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-2 text-lg">Publicate recent</h2>
          {d.recentContent.length === 0 ? <Empty title="Nimic publicat încă" /> : (
            <ul className="divide-y divide-ink/8">
              {d.recentContent.map((r) => <li key={`${r.type}${r.id}`} className="flex items-baseline justify-between gap-4 py-2.5"><span className="min-w-0"><span className="block truncate font-semibold">{r.title}</span><span className="text-sm text-muted">{r.type}</span></span><span className="shrink-0 text-sm text-muted">{formatStamp(r.publishedAt)}</span></li>)}
            </ul>
          )}
        </section>
      </div>
      {can("audit") && (
        <section className="card mt-6 p-5">
          <div className="mb-2 flex items-baseline justify-between gap-4"><h2 className="text-lg">Activitate recentă</h2><Link href="/admin/audit" className="text-sm font-semibold text-brand hover:underline">Tot jurnalul</Link></div>
          <ul className="divide-y divide-ink/8 text-sm">
            {d.recentActivity.map((a) => <li key={a.id} className="flex justify-between gap-4 py-2.5"><span><span className="font-semibold">{a.userName ?? "—"}</span> {actions[a.action] ?? a.action}{!isLogin(a) && ` · ${entities[a.entityType] ?? a.entityType}`}</span><span className="shrink-0 text-muted">{formatStamp(a.timestamp)}</span></li>)}
          </ul>
        </section>
      )}
    </>
  );
}

const monthFormat = new Intl.DateTimeFormat("ro-RO", { month: "short", timeZone: "UTC" });
const monthName = (month: string) => monthFormat.format(new Date(`${month.slice(0, 7)}-01T00:00:00Z`)).replace(".", "");

function MediaEditor({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const can = useCan();
  const act = useAction();
  const { data: lookups } = useLookups();
  const [form, setForm] = useState({ title: item.title, altText: item.altText, containsChildren: item.containsChildren, consentIds: item.consentIds });
  return (
    <Modal title="Detalii fișier" onClose={onClose}>
      {item.kind === "Image" ? <Thumb item={item} className="mb-4 max-h-64 w-full rounded-lg bg-[#f4f5f9] !object-contain" />
        : <a href={item.url} target="_blank" rel="noopener" className="btn-secondary mb-4 self-start">Deschide fișierul</a>}
      <form className="flex flex-1 flex-col gap-5" onSubmit={async (e) => { e.preventDefault(); if (await act(() => request("PUT", `admin/media/${item.id}`, form), "Salvat.")) onClose(); }}>
        <label className="block"><span className="label">Titlu</span><input className="input" required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="block"><span className="label">Descrierea imaginii</span><span className="mb-1.5 block text-[13px] text-muted">Pentru persoanele care folosesc cititoare de ecran. Fără nume de copii.</span>
          <input className="input" maxLength={300} value={form.altText} onChange={(e) => setForm({ ...form, altText: e.target.value })} /></label>
        {item.kind !== "Document" && (
          <fieldset disabled={!can("approve")} className="space-y-3 rounded-lg bg-butter-soft p-4">
            <legend className="sr-only">Consimțământ</legend>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" className="size-5 accent-brand" checked={form.containsChildren} onChange={(e) => setForm({ ...form, containsChildren: e.target.checked })} />Apar copii în acest fișier</label>
            {form.containsChildren && (
              <div>
                <p className="label">Consimțămintele tuturor copiilor care apar</p>
                <div className="max-h-44 space-y-1 overflow-y-auto">
                  {lookups?.consents.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" checked={form.consentIds.includes(c.id)}
                      onChange={(e) => setForm({ ...form, consentIds: e.target.checked ? [...form.consentIds, c.id] : form.consentIds.filter((x) => x !== c.id) })} />{c.name}</label>
                  ))}
                  {lookups && lookups.consents.length === 0 && <p className="text-sm text-muted">{can("approve") ? "Adăugați consimțăminte în fila „Consimțăminte”." : "Doar administratorii gestionează consimțămintele."}</p>}
                </div>
              </div>
            )}
          </fieldset>
        )}
        <FormActions onCancel={onClose} />
      </form>
    </Modal>
  );
}

export function MediaLibraryPage() {
  const can = useCan();
  const act = useAction();
  const confirm = useConfirm();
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
    if (!(await confirm({ title: selected.length === 1 ? "Ștergeți fișierul selectat?" : `Ștergeți ${selected.length} fișiere?`, text: "Ștergerea este definitivă, iar fișierele dispar din toate paginile.", action: "Șterge", danger: true }))) return;
    if (await act(async () => { for (const id of selected) await request("DELETE", `admin/media/${id}`); }, "Fișierele au fost șterse.")) setSelected([]);
  };

  const tabs = can("approve") && <Tabs tabs={[["files", "Fotografii și videoclipuri"], ["consents", "Consimțăminte"]]} value={tab} onChange={setTab} />;
  return (
    <>
      {tab === "consents" ? <Consents tabs={tabs} /> : (
        <>
          <PageTitle title="Bibliotecă media" text="Fișierele noi sunt în așteptare. Publicarea necesită aprobare și, dacă apar copii, consimțământ valabil pentru fiecare." />
          {tabs}
          <Uploader />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select className="input !w-auto" aria-label="Tip" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}><option value="">Toate tipurile</option><option value="Image">Fotografii</option><option value="Video">Videoclipuri</option><option value="Document">PDF</option></select>
            <select className="input !w-auto" aria-label="Aprobare" value={approval} onChange={(e) => { setApproval(e.target.value); setPage(1); }}><option value="">Orice stare</option><option value="Pending">În așteptare</option><option value="Approved">Aprobate</option><option value="Rejected">Respinse</option></select>
            {selected.length > 0 && (
              <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-lg bg-ink py-1.5 pl-4 pr-1.5 text-white lg:top-4" role="group" aria-label="Acțiuni pentru selecție">
                <span className="mr-2 text-sm font-semibold">{selected.length} selectate</span>
                {can("approve") && <><button type="button" className="btn-primary btn-sm" onClick={() => setStatus("Approved")}><Check className="size-4" aria-hidden />Aprobă</button>
                  <button type="button" className="btn-secondary btn-sm !text-ink" onClick={() => setStatus("Rejected")}>Respinge</button></>}
                {can("delete") && <button type="button" className="btn-danger btn-sm" onClick={remove}><Trash2 className="size-4" aria-hidden />Șterge</button>}
              </div>
            )}
          </div>
          {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
            <>
              {data.items.length === 0 && <div className="card"><Empty title="Nu există fișiere" text="Încărcați fotografii, videoclipuri sau documente PDF mai sus." /></div>}
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
                {data.items.map((m) => (
                  <li key={m.id} className={cx("card overflow-hidden", selected.includes(m.id) && "!border-brand ring-2 ring-brand")}>
                    <div className="relative">
                      <button type="button" className="block w-full cursor-pointer" onClick={() => setEditing(m)} aria-label={`Detalii ${m.title}`}><Thumb item={m} className="aspect-square w-full" /></button>
                      <input type="checkbox" aria-label={`Selectează ${m.title}`} className="absolute left-2 top-2 size-5 accent-brand" checked={selected.includes(m.id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, m.id] : selected.filter((x) => x !== m.id))} />
                    </div>
                    <div className="space-y-1.5 p-2.5">
                      <p className="truncate text-sm font-semibold">{m.title}</p>
                      <p className="flex flex-wrap gap-1"><Badge value={m.approvalStatus} />
                        <Pill tone={m.cleared ? "bg-mint-soft" : "bg-pink-soft"}>{m.cleared ? "Publicabil" : "Blocat"}</Pill></p>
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
    groupId: g.groupId, eventId: g.eventId, coverImageId: mediaId, status: g.status, publishedAt: g.publishedAt,
  }), "Coperta a fost schimbată.");
  const addVideo = async (body: { title: string; externalUrl?: string; mediaId?: number }) => {
    if (await act(() => request("POST", `${base}/videos`, body), "Videoclip adăugat.")) setVideo({ title: "", url: "" });
  };

  return (
    <>
      <PageTitle title={g.title} back={{ href: "/admin/galerii", label: "Galerii" }} text="Trageți fotografiile pentru a le reordona, sau folosiți săgețile.">
        <Badge value={g.status} /><Badge value={g.visibility} />
        <button type="button" className="btn-primary" onClick={() => setPicker("Image")}><ImagePlus className="size-4" aria-hidden />Adaugă fotografii</button>
      </PageTitle>

      {images.length === 0 && <div className="card"><Empty icon={ImagePlus} title="Galeria nu are încă fotografii" text="Adăugați fotografii din bibliotecă sau de pe calculator." /></div>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
        {images.map((item, i) => (
          <li key={item.id} draggable onDragStart={() => setDragged(i)} onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragged !== null) order(dragged, i); setDragged(null); }} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image.thumbUrl} alt={item.image.alt || `Fotografia ${i + 1}`} className="aspect-square w-full cursor-move object-cover" />
            <div className="space-y-2 p-2.5">
              <Pill tone={item.cleared ? "bg-mint-soft" : "bg-pink-soft"}>{item.cleared ? "Publicabilă" : "Blocată: aprobare/consimțământ"}</Pill>
              <input key={item.caption} className="input !px-2 !py-1.5 !text-sm" aria-label="Legendă" placeholder="Legendă" maxLength={300} defaultValue={item.caption}
                onBlur={(e) => e.target.value !== item.caption && void act(() => request("PUT", `${base}/media/${item.id}`, { caption: e.target.value }), "Legenda a fost salvată.")} />
              <div className="flex justify-between gap-1">
                <button type="button" className="btn-icon" disabled={i === 0} onClick={() => order(i, i - 1)} aria-label="Mută înainte"><ArrowLeft className="size-4" aria-hidden /></button>
                <button type="button" className={cx("btn-icon", g.coverImageId === item.mediaId && "!bg-butter")} onClick={() => setCover(item.mediaId)} aria-label="Setează ca imagine de copertă" aria-pressed={g.coverImageId === item.mediaId}><Star className="size-4" aria-hidden /></button>
                <button type="button" className="btn-icon hover:!text-rose-700" onClick={() => act(() => request("DELETE", `${base}/media/${item.id}`), "Fotografia a fost scoasă din galerie.")} aria-label="Scoate din galerie"><Trash2 className="size-4" aria-hidden /></button>
                <button type="button" className="btn-icon" disabled={i === images.length - 1} onClick={() => order(i, i + 1)} aria-label="Mută înapoi"><ArrowRight className="size-4" aria-hidden /></button>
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
              <span><strong>{v.title}</strong> <span className="text-sm text-muted">{v.provider === "File" ? "fișier încărcat" : v.provider}</span> {!v.cleared && <Pill tone="bg-pink-soft">Blocat</Pill>}</span>
              <button type="button" className="btn-secondary btn-danger-text btn-sm" onClick={() => act(() => request("DELETE", `${base}/videos/${v.id}`), "Videoclip scos.")}>Scoate</button>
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
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const { data, error } = useQuery({ queryKey: ["messages", page], queryFn: () => request<Paged<Message>>("GET", `admin/messages?page=${page}`) });
  return (
    <>
      <PageTitle title="Mesaje de contact" text="Mesajele se șterg automat după perioada de retenție configurată." />
      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          {data.items.length === 0 && <div className="card"><Empty icon={Mail} title="Nu există mesaje" text="Mesajele trimise prin formularul de contact apar aici." /></div>}
          <ul className="space-y-3">
            {data.items.map((m) => (
              <li key={m.id} className={cx("card border-l-4 p-5", m.isHandled ? "border-l-ink/12" : "border-l-coral")}>
                <p className="flex flex-wrap justify-between gap-2"><span className="flex items-center gap-2.5"><strong className="text-lg font-semibold">{m.name}</strong>{!m.isHandled && <Pill tone="bg-coral/20">Nou</Pill>}</span><span className="text-sm text-muted">{formatStamp(m.createdAt)}</span></p>
                <p className="text-sm"><a className="text-brand underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · ${m.phone}`}</p>
                <p className="mt-3 max-w-3xl whitespace-pre-line">{m.message}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => act(() => request("PUT", `admin/messages/${m.id}/handled?value=${!m.isHandled}`))}>{m.isHandled ? "Marchează nerezolvat" : "Marchează rezolvat"}</button>
                  {can("delete") && <button type="button" className="btn-secondary btn-danger-text btn-sm" onClick={() => void confirm({ title: `Ștergeți mesajul de la ${m.name}?`, text: "Ștergerea este definitivă.", action: "Șterge", danger: true }).then((ok) => ok && act(() => request("DELETE", `admin/messages/${m.id}`), "Mesaj șters."))}>Șterge</button>}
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
      <PageTitle title="Jurnal de activitate" text="Se înregistrează cine, ce și când, fără valorile datelor personale." />
      <input type="search" className="input mb-4 max-w-xs" aria-label="Caută în jurnal" placeholder="Utilizator, entitate, acțiune…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      {error ? <ErrorNote error={error} /> : !data ? <Loading /> : (
        <>
          <div className="card">
            <table className="data-table">
              <thead><tr>{["Data", "Utilizator", "Acțiune", "Element", "Câmpuri modificate"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap">{formatStamp(a.timestamp)}</td><td data-label="Utilizator">{a.userName ?? "—"}</td>
                    <td data-label="Acțiune">{actions[a.action] ?? a.action}</td>
                    <td data-label="Element" title={a.entityId ?? undefined}>{isLogin(a) ? "—" : `${entities[a.entityType] ?? a.entityType} #${a.entityId?.slice(0, 8)}`}</td>
                    <td data-label="Câmpuri" className="text-muted">{a.details || "—"}</td>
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
