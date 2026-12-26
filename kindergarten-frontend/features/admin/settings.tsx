"use client";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { request } from "@/services/browser";
import { useAction, useCan, useMe } from "./context";
import { MediaPicker } from "./media";
import { Badge, ErrorNote, FormActions, Loading, Modal, PageTitle, useConfirm } from "./ui";

interface Setting { key: string; section: string; label: string; type: string; value: string; maxLength: number; preview: string | null }

export function SettingsPage() {
  const act = useAction();
  const { data, error } = useQuery({ queryKey: ["settings"], queryFn: () => request<Setting[]>("GET", "admin/settings") });
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [picking, setPicking] = useState<Setting | null>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  if (error) return <ErrorNote error={error} />;
  if (!data) return <Loading />;
  const dirty = Object.keys(changes).length;
  const sections = [...new Set(data.map((s) => s.section))];
  const set = (key: string, value: string) => setChanges((c) => ({ ...c, [key]: value }));

  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await act(() => request("PUT", "admin/settings", changes), "Setările au fost salvate.")) setChanges({}); }}>
      <PageTitle title="Configurări site" text="Textele, imaginile și datele de contact afișate pe site. Imaginile apar doar după aprobare în biblioteca media." />
      <div className="gap-8 xl:grid xl:grid-cols-[12rem_1fr]">
      <nav aria-label="Secțiuni" className="mb-5 xl:mb-0">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 xl:sticky xl:top-8 xl:block xl:space-y-1">
          {sections.map((section, i) => <li key={section}><a href={`#sectiune-${i}`} className="block py-1.5 font-medium text-muted hover:text-brand hover:underline">{section}</a></li>)}
        </ul>
      </nav>
      <div className="min-w-0">
      {sections.map((section, i) => (
        <fieldset key={section} id={`sectiune-${i}`} className="card mb-6 grid scroll-mt-20 gap-x-5 gap-y-4 p-5 sm:p-6 md:grid-cols-2 lg:scroll-mt-8">
          <legend className="float-left mb-1 font-display text-xl font-bold md:col-span-2">{section}</legend>
          {data.filter((s) => s.section === section).map((s) => {
            const value = changes[s.key] ?? s.value;
            const preview = changes[s.key] === undefined ? s.preview : previews[s.key];
            return (
              <div key={s.key} className={s.type === "TextArea" ? "md:col-span-2" : undefined}>
                <label className="label" htmlFor={s.key}>{s.label}</label>
                {s.type === "Video" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge value={value ? "Film ales" : "Niciun film"} />
                    <button id={s.key} type="button" className="btn-secondary btn-sm" onClick={() => setPicking(s)}>Alege filmul</button>
                    {value && <button type="button" className="btn-secondary btn-sm" onClick={() => set(s.key, "")}>Elimină</button>}
                  </div>
                ) : s.type === "Image" ? (
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {value && preview ? <img src={preview} alt="" className="size-20 rounded-lg object-cover" /> : <span className="grid size-20 place-items-center rounded-lg bg-ink/6 text-[13px] text-muted">Implicit</span>}
                    <button id={s.key} type="button" className="btn-secondary btn-sm" onClick={() => setPicking(s)}>Alege imaginea</button>
                    {value && <button type="button" className="btn-secondary btn-sm" onClick={() => set(s.key, "")}>Elimină</button>}
                  </div>
                ) : s.type === "TextArea" ? (
                  <textarea id={s.key} className="input" rows={s.maxLength > 4000 ? 10 : 4} maxLength={s.maxLength} value={value} onChange={(e) => set(s.key, e.target.value)} />
                ) : (
                  <input id={s.key} className="input" type={s.type === "Email" ? "email" : s.type === "Url" ? "url" : "text"} maxLength={s.maxLength} value={value} onChange={(e) => set(s.key, e.target.value)} />
                )}
              </div>
            );
          })}
        </fieldset>
      ))}
      </div>
      </div>
      {dirty > 0 && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-3 rounded-xl bg-ink py-3 pl-5 pr-3 text-white shadow-lift">
          <p className="mr-auto font-medium" role="status">{dirty === 1 ? "O modificare nesalvată" : `${dirty} modificări nesalvate`}</p>
          <button type="button" className="btn-secondary !text-ink" onClick={() => setChanges({})}>Renunță</button>
          <button type="submit" className="btn-primary">Salvează ({dirty})</button>
        </div>
      )}
      {picking && <MediaPicker kind={picking.type === "Video" ? "Video" : "Image"} onClose={() => setPicking(null)}
        onPick={([m]) => { set(picking.key, m.publicId); setPreviews((p) => ({ ...p, [picking.key]: m.thumbUrl })); setPicking(null); }} />}
    </form>
  );
}

interface User { id: string; email: string; displayName: string; role: string; permissions: string[]; isActive: boolean }
const modules: [string, string][] = [["groups", "Grupe"], ["galleries", "Galerii"], ["media", "Fotografii și video"], ["announcements", "Anunțuri"],
  ["schedules", "Orar"], ["curriculum", "Programă"], ["events", "Evenimente"], ["documents", "Documente"]];
const empty = { id: "", email: "", displayName: "", role: "Editor", permissions: [] as string[], isActive: true };

export function UsersPage() {
  const me = useMe();
  const can = useCan();
  const act = useAction();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<(User & { password?: string }) | null>(null);
  const { data, error } = useQuery({ queryKey: ["users"], enabled: can("users"), queryFn: () => request<User[]>("GET", "admin/users") });
  if (!can("users")) return <ErrorNote error={new Error("Doar SuperAdmin poate gestiona utilizatorii.")} />;
  if (error) return <ErrorNote error={error} />;
  if (!data) return <Loading />;

  const remove = async (u: User) => {
    if (await confirm({ title: `Ștergeți contul „${u.displayName}”?`, text: "Persoana nu se va mai putea autentifica. Pentru o oprire temporară, dezactivați contul.", action: "Șterge contul", danger: true }))
      void act(() => request("DELETE", `admin/users/${u.id}`), "Cont șters.");
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ...body } = editing!;
    if (await act(() => request(id ? "PUT" : "POST", id ? `admin/users/${id}` : "admin/users", { ...body, password: body.password || null }), "Utilizator salvat.")) setEditing(null);
  };

  return (
    <>
      <PageTitle title="Utilizatori și roluri" text="Admin gestionează conținutul; Editor lucrează doar în modulele bifate și nu poate publica sau șterge. Pentru a alege imagini, bifați și „Fotografii și video”.">
        <button type="button" className="btn-primary" onClick={() => setEditing(empty)}><Plus className="size-4" aria-hidden />Adaugă utilizator</button>
      </PageTitle>
      <div className="card">
        <table className="data-table">
          <thead><tr>{["Nume", "Email", "Rol", "Stare", ""].map((h, i) => <th key={i} scope="col">{h || <span className="sr-only">Acțiuni</span>}</th>)}</tr></thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td className="font-semibold">{u.displayName}</td><td data-label="Email">{u.email}</td><td data-label="Rol">{u.role}</td>
                <td data-label="Stare"><Badge value={u.isActive ? "Active" : "Inactive"} /></td>
                <td>
                  <div className="flex flex-1 gap-0.5 md:justify-end">
                    <button type="button" className="btn-icon" aria-label={`Modifică ${u.displayName}`} title="Modifică" onClick={() => setEditing(u)}><Pencil className="size-4" aria-hidden /></button>
                    {u.id !== me.id && <button type="button" className="btn-icon hover:!bg-rose-50 hover:!text-rose-700" aria-label={`Șterge ${u.displayName}`} title="Șterge" onClick={() => remove(u)}><Trash2 className="size-4" aria-hidden /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <Modal title={editing.id ? "Modifică utilizator" : "Utilizator nou"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="flex flex-1 flex-col gap-5">
            <label className="block"><span className="label">Nume afișat</span><input className="input" required maxLength={100} value={editing.displayName} onChange={(e) => setEditing({ ...editing, displayName: e.target.value })} /></label>
            <label className="block"><span className="label">Email</span><input className="input" type="email" required value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></label>
            <label className="block"><span className="label">{editing.id ? "Parolă nouă (opțional)" : "Parolă"}</span>
              <input className="input" type="password" autoComplete="new-password" minLength={12} required={!editing.id} value={editing.password ?? ""} onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
              <span className="mt-1 block text-[13px] text-muted">Minim 12 caractere, cu literă mare, literă mică, cifră și simbol.</span></label>
            <label className="block"><span className="label">Rol</span><select className="input" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}><option>Editor</option><option>Admin</option><option>SuperAdmin</option></select></label>
            {editing.role === "Editor" && (
              <fieldset><legend className="label">Module permise</legend><div className="grid grid-cols-2 gap-2">
                {modules.map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" checked={editing.permissions.includes(key)}
                    onChange={(e) => setEditing({ ...editing, permissions: e.target.checked ? [...editing.permissions, key] : editing.permissions.filter((x) => x !== key) })} />{label}</label>
                ))}
              </div></fieldset>
            )}
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-brand" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} />Cont activ</label>
            <FormActions onCancel={() => setEditing(null)} />
          </form>
        </Modal>
      )}
    </>
  );
}

export function AccountPage() {
  const me = useMe();
  const act = useAction();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  return (
    <>
      <PageTitle title="Contul meu" text={`${me.email} · ${me.roles.join(", ")}`} />
      <form className="card max-w-md space-y-4 p-6" onSubmit={async (e) => { e.preventDefault(); if (await act(() => request("POST", "auth/password", form), "Parola a fost schimbată.")) setForm({ currentPassword: "", newPassword: "" }); }}>
        <label className="block"><span className="label">Parola actuală</span><input className="input" type="password" autoComplete="current-password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></label>
        <label className="block"><span className="label">Parola nouă (minim 12 caractere)</span><input className="input" type="password" autoComplete="new-password" minLength={12} required value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></label>
        <button type="submit" className="btn-primary">Schimbă parola</button>
      </form>
    </>
  );
}
