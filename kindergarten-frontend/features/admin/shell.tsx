"use client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarClock, CalendarDays, FileText, Images, LayoutDashboard, LogOut, Mail, Megaphone, Menu, Settings, ShieldCheck, UserCog, Users, Video, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Mascot } from "@/components/illustrations/Mascot";
import { cx } from "@/lib/format";
import { ApiError, request } from "@/services/browser";
import { MeContext, ToastProvider } from "./context";
import type { Me } from "./types";
import { ErrorNote, Loading } from "./ui";

export function AdminProviders({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 15_000, retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2 } },
  }));
  return <QueryClientProvider client={client}><ToastProvider>{children}</ToastProvider></QueryClientProvider>;
}

const menu = [
  ["/admin", "Dashboard", LayoutDashboard, ""],
  ["/admin/grupe", "Grupe", Users, "groups"],
  ["/admin/galerii", "Galerii", Images, "galleries"],
  ["/admin/media", "Fotografii și video", Video, "media"],
  ["/admin/anunturi", "Anunțuri", Megaphone, "announcements"],
  ["/admin/orar", "Orar", CalendarClock, "schedules"],
  ["/admin/programa", "Programă educațională", BookOpen, "curriculum"],
  ["/admin/evenimente", "Evenimente", CalendarDays, "events"],
  ["/admin/documente", "Documente", FileText, "documents"],
  ["/admin/mesaje", "Mesaje", Mail, "settings"],
  ["/admin/utilizatori", "Utilizatori", UserCog, "users"],
  ["/admin/setari", "Configurări site", Settings, "settings"],
  ["/admin/audit", "Audit și activitate", ShieldCheck, "audit"],
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: me, error } = useQuery({ queryKey: ["me"], queryFn: () => request<Me>("GET", "auth/me"), refetchOnWindowFocus: true });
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
      <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
        <div className="flex items-center justify-between border-b border-ink/10 bg-white px-4 py-3 lg:hidden">
          <span className="font-display font-extrabold">Administrare</span>
          <button type="button" aria-expanded={open} aria-label="Meniu" onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
        </div>
        <aside className={cx("border-r border-ink/10 bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col", open ? "flex flex-col" : "hidden")}>
          <Link href="/admin" className="flex items-center gap-2 px-4 py-4"><Mascot kind="Bee" className="size-10" /><span className="font-display text-lg font-extrabold">Administrare</span></Link>
          <nav aria-label="Meniu administrativ" className="flex-1 overflow-y-auto px-3">
            {menu.filter(([, , , permission]) => !permission || me.permissions.includes(permission)).map(([href, label, Glyph]) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
                className={cx("mb-0.5 flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-bold transition hover:bg-lavender-soft", active(href) && "bg-lavender text-violet-dark")}>
                <Glyph className="size-4.5" aria-hidden />{label}
              </Link>
            ))}
          </nav>
          <div className="space-y-1 border-t border-ink/10 p-3 text-sm">
            <Link href="/admin/cont" className="block truncate rounded-xl px-3 py-1.5 font-bold hover:bg-lavender-soft">{me.displayName}</Link>
            <Link href="/" target="_blank" className="block rounded-xl px-3 py-1.5 hover:bg-lavender-soft">Vezi site-ul</Link>
            <button type="button" onClick={logout} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 hover:bg-pink-soft"><LogOut className="size-4" aria-hidden />Deconectare</button>
          </div>
        </aside>
        <main className="min-w-0 p-4 sm:p-8">{children}</main>
      </div>
    </MeContext.Provider>
  );
}
