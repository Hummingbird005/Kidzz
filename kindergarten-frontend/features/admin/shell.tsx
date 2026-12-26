"use client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarClock, CalendarDays, ExternalLink, FileText, Images, LayoutDashboard, LogOut, Mail, Megaphone, Menu, Settings, ShieldCheck, UserCog, Users, Video, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Mascot } from "@/components/illustrations/Mascot";
import { cx } from "@/lib/format";
import { ApiError, request } from "@/services/browser";
import { MeContext, ToastProvider } from "./context";
import type { Me } from "./types";
import { ConfirmProvider, ErrorNote, Loading } from "./ui";

export function AdminProviders({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 15_000, retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2 } },
  }));
  return <QueryClientProvider client={client}><ToastProvider>{children}</ToastProvider></QueryClientProvider>;
}

const menu = [
  ["", [["/admin", "Dashboard", LayoutDashboard, ""]]],
  ["Conținut", [
    ["/admin/grupe", "Grupe", Users, "groups"], ["/admin/anunturi", "Anunțuri", Megaphone, "announcements"],
    ["/admin/evenimente", "Evenimente", CalendarDays, "events"], ["/admin/orar", "Orar", CalendarClock, "schedules"],
    ["/admin/programa", "Programă educațională", BookOpen, "curriculum"], ["/admin/documente", "Documente", FileText, "documents"],
  ]],
  ["Fotografii și video", [["/admin/galerii", "Galerii", Images, "galleries"], ["/admin/media", "Bibliotecă media", Video, "media"]]],
  ["Administrare", [
    ["/admin/mesaje", "Mesaje", Mail, "settings"], ["/admin/setari", "Configurări site", Settings, "settings"],
    ["/admin/utilizatori", "Utilizatori", UserCog, "users"], ["/admin/audit", "Jurnal de activitate", ShieldCheck, "audit"],
  ]],
] as const satisfies readonly (readonly [string, readonly (readonly [string, string, LucideIcon, string])[]])[];

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: me, error } = useQuery({ queryKey: ["me"], queryFn: () => request<Me>("GET", "auth/me"), refetchOnWindowFocus: true });
  // Shares its cache entry with the dashboard; feeds the counters next to the menu items.
  const { data: counts } = useQuery({ queryKey: ["dashboard"], enabled: !!me, queryFn: () => request<{ pendingMedia: number; unreadMessages: number }>("GET", "admin/dashboard") });
  const waiting: Record<string, number | undefined> = { "/admin/media": counts?.pendingMedia, "/admin/mesaje": counts?.unreadMessages };
  const unauthorised = error instanceof ApiError && error.status === 401;

  useEffect(() => { if (unauthorised) router.replace("/admin/login"); }, [unauthorised, router]);
  useEffect(() => setOpen(false), [pathname]);

  if (unauthorised || (!me && !error)) return <div className="mx-auto max-w-md p-10"><Loading /></div>;
  if (!me) return <div className="p-10"><ErrorNote error={error} /></div>;

  const active = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  const logout = async () => {
    await request("POST", "auth/logout");
    // A full navigation drops every cached record from memory.
    window.location.assign("/admin/login");
  };

  return (
    <MeContext.Provider value={me}>
      <div className="admin min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
        <div className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-2.5 text-white lg:hidden">
          <span className="flex items-center gap-2 font-display text-lg font-bold"><span className="rounded-lg bg-butter p-0.5"><Mascot kind="Bee" className="size-8" /></span>Administrare</span>
          <button type="button" className="grid size-11 place-items-center" aria-expanded={open} aria-controls="meniu-admin" aria-label="Meniu" onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
        </div>
        <aside id="meniu-admin" className={cx("bg-ink text-white [&_:focus-visible]:outline-butter lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col", open ? "flex flex-col" : "hidden")}>
          <Link href="/admin" className="hidden items-center gap-2.5 px-5 pb-3 pt-5 lg:flex"><span className="rounded-lg bg-butter p-0.5"><Mascot kind="Bee" className="size-9" /></span><span className="font-display text-xl font-bold">Administrare</span></Link>
          <nav aria-label="Meniu administrativ" className="flex-1 overflow-y-auto px-3 py-2 [scrollbar-color:rgb(255_255_255/0.25)_transparent] [scrollbar-width:thin]">
            {menu.map(([group, items]) => {
              const allowed = items.filter(([, , , permission]) => !permission || me.permissions.includes(permission));
              return allowed.length > 0 && (
                <div key={group} className="mb-4 lg:mb-3">
                  {group && <p className="px-3 pb-1 text-[13px] text-white/65">{group}</p>}
                  {allowed.map(([href, label, Glyph]) => (
                    <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
                      className={cx("flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] lg:py-1.5 font-medium transition-colors", active(href) ? "bg-white text-ink" : "text-white/85 hover:bg-white/10 hover:text-white")}>
                      <Glyph className="size-4.5 shrink-0" aria-hidden />{label}
                      {!!waiting[href] && <span className="ml-auto rounded-md bg-butter px-1.5 text-[13px] font-bold text-ink">{waiting[href]}<span className="sr-only"> în așteptare</span></span>}
                    </Link>
                  ))}
                </div>
              );
            })}
          </nav>
          <div className="border-t border-white/15 p-3">
            <Link href="/admin/cont" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/10">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-butter font-display font-bold text-ink">{me.displayName.slice(0, 1).toUpperCase()}</span>
              <span className="min-w-0 leading-tight"><span className="block truncate font-semibold">{me.displayName}</span><span className="block truncate text-[13px] text-white/65">{me.roles.join(", ")}</span></span>
            </Link>
            <div className="mt-1 flex justify-between gap-1 text-sm text-white/85">
              <Link href="/" target="_blank" className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4 shrink-0" aria-hidden />Vezi site-ul</Link>
              <button type="button" onClick={logout} className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 hover:bg-white/10 hover:text-white"><LogOut className="size-4 shrink-0" aria-hidden />Deconectare</button>
            </div>
          </div>
        </aside>
        <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8"><ConfirmProvider><div className="mx-auto max-w-6xl">{children}</div></ConfirmProvider></main>
      </div>
    </MeContext.Provider>
  );
}
