"use client";
import { CalendarClock, Images, ListChecks } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { mascotTheme } from "@/components/illustrations/Mascot";
import { colors, iconLabels } from "@/components/ui/Icon";
import { formatDate, formatStamp, hhmm } from "@/lib/format";
import { request } from "@/services/browser";
import { useCan, useLookups } from "./context";
import { statusFields, type Field } from "./fields";
import { ResourcePage, type Column } from "./ResourcePage";
import type { Lookup } from "./types";
import { Badge, Loading, Pill, Tabs } from "./ui";

const options = (list: Lookup[] = []): [number, string][] => list.map((x) => [x.id, x.name]);
const status: Column = { label: "Stare", render: (r) => <Badge value={r.status} /> };
const groupColumn: Column = { label: "Grupa", render: (r) => r.groupName ?? "—" };
const icons = Object.entries(iconLabels);

/** Forms with drop-downs wait for the lookup lists, so selected values are never lost. */
function WithLookups({ children }: { children: (data: NonNullable<ReturnType<typeof useLookups>["data"]>) => React.ReactNode }) {
  const { data } = useLookups();
  return data ? <>{children(data)}</> : <Loading />;
}

export function Groups() {
  const [tab, setTab] = useState("groups");
  const tabs = <Tabs tabs={[["groups", "Grupe"], ["staff", "Educatoare și personal"]]} value={tab} onChange={setTab} />;
  return (
    <>
      <WithLookups>{(l) => tab === "groups" ? (
        <ResourcePage key="g" tabs={tabs} title="Grupe" endpoint="groups" singular="grupă" statusFilter
          text="Galeriile se asociază din modulul Galerii, activitățile din Programa, iar orarul din modulul Orar."
          columns={[
            { label: "Nume", sort: "name", render: (r) => <strong className="font-semibold">{r.name}</strong> },
            { label: "Vârsta", render: (r) => `${r.ageFromYears}–${r.ageToYears} ani` },
            { label: "Personaj", render: (r) => mascotTheme[r.mascot as keyof typeof mascotTheme].name },
            { label: "Ordine", sort: "sortorder", render: (r) => r.sortOrder }, status,
          ]}
          fields={[
            { name: "name", label: "Numele grupei", required: true, max: 100 },
            { name: "slug", label: "Adresa paginii", max: 150, hint: "Se generează automat din titlu dacă rămâne goală.", advanced: true },
            { name: "ageFromYears", label: "Vârsta de la (ani)", type: "number", min: 1, max: 8, default: 3, required: true },
            { name: "ageToYears", label: "Vârsta până la (ani)", type: "number", min: 1, max: 8, default: 4, required: true },
            { name: "mascot", label: "Personaj", type: "select", options: Object.entries(mascotTheme).map(([k, v]) => [k, v.name]), default: "Bee" },
            { name: "sortOrder", label: "Ordine de afișare", type: "number", default: 0, advanced: true },
            { name: "shortDescription", label: "Descriere scurtă", type: "textarea", max: 300 },
            { name: "description", label: "Descriere", type: "textarea", max: 4000 },
            { name: "educationalInfo", label: "Informații educaționale", type: "textarea", max: 4000 },
            { name: "coverImageId", label: "Fotografie reprezentativă", type: "image" },
            { name: "educatorIds", label: "Educatoare", type: "multiselect", options: options(l.educators) },
            { name: "assistantIds", label: "Personal responsabil", type: "multiselect", options: options(l.educators) },
            ...statusFields,
          ]} />
      ) : (
        <ResourcePage key="s" tabs={tabs} title="Educatoare și personal" endpoint="educators" singular="persoană"
          columns={[{ label: "Nume", render: (r) => <strong className="font-semibold">{r.fullName}</strong> }, { label: "Funcție", render: (r) => r.title }]}
          fields={[
            { name: "fullName", label: "Nume complet", required: true, max: 150 },
            { name: "title", label: "Funcție", max: 150 },
            { name: "bio", label: "Prezentare", type: "textarea", max: 2000 },
            { name: "photoId", label: "Fotografie", type: "image" },
          ]} />
      )}</WithLookups>
    </>
  );
}

export function Galleries() {
  return (
    <WithLookups>{(l) => (
      <ResourcePage title="Galerii" endpoint="galleries" singular="galerie" statusFilter
        text="O fotografie apare public doar dacă galeria este publică și publicată, iar fotografia este aprobată și are consimțământ."
        columns={[
          { label: "Titlu", sort: "title", render: (r) => <Link className="font-semibold text-brand hover:underline" href={`/admin/galerii/${r.id}`}>{r.title}</Link> },
          { label: "Eveniment", render: (r) => r.eventTitle ?? "—" }, groupColumn, { label: "Conținut", render: (r) => `${r.imageCount} foto · ${r.videoCount} video` },
          { label: "Acces", render: (r) => <Badge value={r.visibility} /> }, status,
        ]}
        linked rowActions={(r) => <Link className="btn-secondary btn-sm" href={`/admin/galerii/${r.id}`}><Images className="size-4" aria-hidden />Fișiere</Link>}
        fields={[
          { name: "title", label: "Titlu", required: true, max: 150 },
          { name: "slug", label: "Adresa paginii", max: 150, hint: "Se generează automat din titlu dacă rămâne goală.", advanced: true },
          { name: "eventId", label: "Eveniment", type: "select", numeric: true, options: options(l.events), hint: "Albumul apare la data evenimentului și pe pagina lui." },
          { name: "groupId", label: "Grupa", type: "select", numeric: true, options: options(l.groups) },
          { name: "category", label: "Categorie", max: 80, hint: "Ex.: Serbări, Ateliere, Excursii" },
          { name: "visibility", label: "Cine poate vedea", type: "select", default: "Public",
            options: [["Public", "Toți vizitatorii"], ["Staff", "Doar personalul autentificat"], ["Restricted", "Doar administratorii"]] },
          { name: "description", label: "Descriere", type: "textarea", max: 2000 },
          { name: "coverImageId", label: "Imagine de copertă", type: "image" },
          ...statusFields,
        ]} />
    )}</WithLookups>
  );
}

export function Announcements() {
  return (
    <ResourcePage title="Anunțuri" endpoint="announcements" singular="anunț" statusFilter
      columns={[
        { label: "Titlu", sort: "title", render: (r) => <span><strong className="font-semibold">{r.title}</strong>{r.isImportant && <span className="ml-2"><Pill tone="bg-peach-soft">Important</Pill></span>}</span> },
        { label: "Publicat", sort: "publishedat", render: (r) => (r.publishedAt ? formatStamp(r.publishedAt) : "—") },
        { label: "Autor", render: (r) => r.authorName }, status,
      ]}
      fields={[
        { name: "title", label: "Titlu", required: true, max: 150 },
        { name: "slug", label: "Adresa paginii", max: 150, hint: "Se generează automat din titlu dacă rămâne goală.", advanced: true },
        { name: "summary", label: "Descriere scurtă", type: "textarea", required: true, max: 400 },
        { name: "contentHtml", label: "Conținut", type: "richtext", required: true },
        { name: "imageId", label: "Imagine reprezentativă", type: "image" },
        ...statusFields,
        { name: "expiresAt", label: "Data expirării (opțional)", type: "datetime" },
        { name: "isImportant", label: "Anunț important", type: "checkbox" },
        { name: "metaTitle", label: "Titlu pentru Google", max: 70, hint: "Gol = titlul anunțului.", advanced: true },
        { name: "metaDescription", label: "Descriere pentru Google", max: 170, hint: "Gol = descrierea scurtă.", advanced: true },
      ]} />
  );
}

export function Schedules() {
  return (
    <WithLookups>{(l) => (
      <ResourcePage title="Orar" endpoint="schedules" singular="orar" statusFilter
        text="Un singur orar general, plus câte unul opțional pentru fiecare grupă."
        columns={[
          { label: "Nume", render: (r) => <Link className="font-semibold text-brand hover:underline" href={`/admin/orar/${r.id}`}>{r.name}</Link> },
          { label: "Grupa", render: (r) => r.groupName ?? "General" }, { label: "Activități", render: (r) => r.activityCount }, status,
        ]}
        linked rowActions={(r) => <Link className="btn-secondary btn-sm" href={`/admin/orar/${r.id}`}><CalendarClock className="size-4" aria-hidden />Activități</Link>}
        fields={[
          { name: "name", label: "Nume", required: true, max: 100 },
          { name: "groupId", label: "Grupa (gol = general)", type: "select", numeric: true, options: options(l.groups) },
          ...statusFields,
        ]} />
    )}</WithLookups>
  );
}

export function ScheduleActivities({ id }: { id: number }) {
  return (
    <>
      <ResourcePage title="Activitățile din orar" back={{ href: "/admin/orar", label: "Orare" }} endpoint="schedule-activities" singular="activitate"
        params={{ parentId: String(id) }} extra={{ dailyScheduleId: id }}
        onReorder={(ids) => request("PUT", `admin/schedule-activities/order/${id}`, ids)}
        columns={[
          { label: "Interval", render: (r) => `${hhmm(r.startTime)}${r.endTime ? ` – ${hhmm(r.endTime)}` : ""}` },
          { label: "Activitate", render: (r) => <span><strong className="font-semibold">{r.title}</strong><span className="block text-muted">{r.description}</span></span> },
          { label: "Pictogramă", render: (r) => iconLabels[r.icon as keyof typeof iconLabels] ?? r.icon },
        ]}
        fields={[
          { name: "title", label: "Titlu", required: true, max: 150 },
          { name: "icon", label: "Pictogramă", type: "select", options: icons, default: "sun" },
          { name: "startTime", label: "Ora de început", type: "time", required: true },
          { name: "endTime", label: "Ora de final", type: "time" },
          { name: "description", label: "Descriere", type: "textarea", max: 500 },
        ]} />
    </>
  );
}

export function Curriculum() {
  const [tab, setTab] = useState("programs");
  const tabs = <Tabs tabs={[["programs", "Programe"], ["categories", "Categorii / domenii"]]} value={tab} onChange={setTab} />;
  return (
    <>
      <WithLookups>{(l) => tab === "programs" ? (
        <ResourcePage key="p" tabs={tabs} title="Programă educațională" endpoint="programs" singular="program" statusFilter
          columns={[
            { label: "Titlu", sort: "title", render: (r) => <Link className="font-semibold text-brand hover:underline" href={`/admin/programa/${r.id}`}>{r.title}</Link> },
            { label: "Perioada", sort: "periodstart", render: (r) => (r.periodStart ? `${formatDate(r.periodStart)}${r.periodEnd ? ` – ${formatDate(r.periodEnd)}` : ""}` : "—") },
            { label: "Activități", render: (r) => r.activityCount }, status,
          ]}
          linked rowActions={(r) => <Link className="btn-secondary btn-sm" href={`/admin/programa/${r.id}`}><ListChecks className="size-4" aria-hidden />Activități</Link>}
          fields={[
            { name: "title", label: "Titlu", required: true, max: 150 },
            { name: "slug", label: "Adresa paginii", max: 150, hint: "Se generează automat din titlu dacă rămâne goală.", advanced: true },
            { name: "periodStart", label: "Început perioadă", type: "date" },
            { name: "periodEnd", label: "Sfârșit perioadă", type: "date" },
            { name: "description", label: "Descriere", type: "textarea", max: 4000 },
            { name: "groupIds", label: "Grupe", type: "multiselect", options: options(l.groups) },
            { name: "documentId", label: "Document PDF (din modulul Documente)", type: "select", numeric: true, options: options(l.documents) },
            ...statusFields,
          ]} />
      ) : (
        <ResourcePage key="c" tabs={tabs} title="Categorii educaționale" endpoint="categories" singular="categorie"
          columns={[{ label: "Nume", render: (r) => <strong className="font-semibold">{r.name}</strong> }, { label: "Culoare", render: (r) => colors[r.color]?.label ?? r.color }, { label: "Ordine", render: (r) => r.sortOrder }]}
          fields={[
            { name: "name", label: "Nume", required: true, max: 100 },
            { name: "sortOrder", label: "Ordine", type: "number", default: 0, advanced: true },
            { name: "icon", label: "Pictogramă", type: "select", options: icons, default: "book" },
            { name: "color", label: "Culoare", type: "select", options: Object.entries(colors).map(([k, v]) => [k, v.label]), default: "mint" },
            { name: "description", label: "Descriere", type: "textarea", max: 1000 },
          ]} />
      )}</WithLookups>
    </>
  );
}

export function ProgramActivities({ id }: { id: number }) {
  return (
    <>
      <WithLookups>{(l) => (
        <ResourcePage title="Activitățile programului" back={{ href: "/admin/programa", label: "Programe" }} endpoint="activities" singular="activitate" params={{ parentId: String(id) }} extra={{ programId: id }}
          columns={[{ label: "Titlu", render: (r) => <strong className="font-semibold">{r.title}</strong> }, { label: "Domeniu", render: (r) => r.categoryName }, { label: "Ordine", render: (r) => r.sortOrder }]}
          fields={[
            { name: "title", label: "Titlu", required: true, max: 150 },
            { name: "categoryId", label: "Domeniu", type: "select", numeric: true, required: true, options: options(l.categories) },
            { name: "sortOrder", label: "Ordine", type: "number", default: 0, advanced: true },
            { name: "description", label: "Descriere", type: "textarea", max: 2000 },
            { name: "objectives", label: "Obiective educaționale", type: "textarea", max: 2000 },
          ]} />
      )}</WithLookups>
    </>
  );
}

export function Events() {
  const can = useCan();
  return (
    <WithLookups>{(l) => (
      <ResourcePage title="Activități și evenimente" endpoint="events" singular="eveniment" statusFilter
        rowActions={can("galleries") ? (r) => <Link className="btn-secondary btn-sm" href={`/admin/galerii?${new URLSearchParams({ nou: "", eventId: String(r.id), title: r.title })}`}><Images className="size-4" aria-hidden />Album nou</Link> : undefined}
        columns={[
          { label: "Titlu", sort: "title", render: (r) => <strong className="font-semibold">{r.title}</strong> },
          { label: "Data", sort: "startsat", render: (r) => formatStamp(r.startsAt) },
          { label: "Locația", render: (r) => r.location }, groupColumn, status,
        ]}
        fields={[
          { name: "title", label: "Titlu", required: true, max: 150 },
          { name: "slug", label: "Adresa paginii", max: 150, hint: "Se generează automat din titlu dacă rămâne goală.", advanced: true },
          { name: "startsAt", label: "Începe", type: "datetime", required: true },
          { name: "endsAt", label: "Se termină", type: "datetime" },
          { name: "location", label: "Locația", max: 200 },
          { name: "groupId", label: "Grupa", type: "select", numeric: true, options: options(l.groups) },
          { name: "description", label: "Descriere", type: "textarea", max: 4000 },
          { name: "imageId", label: "Imagine", type: "image" },
          ...statusFields,
        ]} />
    )}</WithLookups>
  );
}

export function Documents() {
  return (
    <ResourcePage title="Documente" endpoint="documents" singular="document" statusFilter
      text="Un document apare public după ce este publicat, iar fișierul PDF este aprobat în biblioteca media."
      columns={[
        { label: "Titlu", render: (r) => <a className="font-semibold text-brand underline" href={r.url} target="_blank" rel="noopener">{r.title}</a> },
        { label: "Fișier", render: (r) => <Badge value={r.cleared ? "Approved" : "Pending"} /> }, status,
      ]}
      fields={[
        { name: "title", label: "Titlu", required: true, max: 150 },
        { name: "description", label: "Descriere", type: "textarea", max: 1000 },
        { name: "fileId", label: "Fișier PDF", type: "file", required: true },
        ...statusFields,
      ]} />
  );
}

const consentFields: Field[] = [
  { name: "childReference", label: "Cod intern copil", required: true, max: 50, hint: "Folosiți un cod, nu numele complet." },
  { name: "guardianName", label: "Părinte / tutore", required: true, max: 150 },
  { name: "scope", label: "Acoperire", type: "select", default: "PrivateOnly", options: [["PrivateOnly", "Doar uz intern / privat"], ["PublicWebsite", "Publicare pe site"]] },
  { name: "grantedOn", label: "Acordat la", type: "date", required: true },
  { name: "expiresOn", label: "Expiră la", type: "date" },
  { name: "revoked", label: "Consimțământ retras", type: "checkbox" },
  { name: "notes", label: "Observații (ex. unde este formularul semnat)", type: "textarea", max: 1000 },
];

export function Consents({ tabs }: { tabs?: React.ReactNode }) {
  const can = useCan();
  if (!can("approve")) return null;
  return (
    <ResourcePage tabs={tabs} title="Consimțăminte" endpoint="consents" singular="consimțământ"
      text="Retragerea unui consimțământ ascunde imediat toate fotografiile asociate."
      columns={[
        { label: "Cod copil", render: (r) => <strong className="font-semibold">{r.childReference}</strong> }, { label: "Părinte / tutore", render: (r) => r.guardianName },
        { label: "Acoperire", render: (r) => (r.scope === "PublicWebsite" ? "Site public" : "Privat") },
        { label: "Valabilitate", render: (r) => `${r.grantedOn} → ${r.expiresOn ?? "nelimitat"}` },
        { label: "Fișiere", render: (r) => r.mediaCount }, { label: "Stare", render: (r) => (r.revoked ? <Badge value="Rejected" /> : <Badge value="Approved" />) },
      ]}
      fields={consentFields} />
  );
}
