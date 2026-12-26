"use client";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { cx } from "@/lib/format";
import { nav } from "./nav";

export function PublicHeader({ name, logo }: { name: string; logo?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div className={cx("mx-auto max-w-7xl border border-white/70 backdrop-blur-md transition-all", open ? "rounded-3xl bg-cream/95" : "rounded-full", scrolled || open ? "bg-cream/90 shadow-lift" : "bg-white/60 shadow-soft")}>
      <div className="flex h-18 items-center justify-between gap-4 pl-4 pr-3">
        <Link href="/" aria-label={`${name} – pagina principală`}><Logo name={name} src={logo} /></Link>
        <nav aria-label="Meniu principal" className="hidden items-center gap-0.5 xl:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined}
              className={cx("rounded-full px-3 py-2 text-[15px] font-bold transition hover:bg-lavender-soft", active(item.href) && "bg-lavender text-violet-dark")}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/contact" className="btn-primary btn-sm hidden sm:inline-flex">Contact</Link>
          <button type="button" className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-ink/10 xl:hidden"
            aria-expanded={open} aria-controls="meniu-mobil" aria-label={open ? "Închide meniul" : "Deschide meniul"} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="meniu-mobil" aria-label="Meniu mobil" className="overflow-hidden xl:hidden"
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <ul className="grid max-h-[75vh] px-3 gap-1 overflow-y-auto pb-5 sm:grid-cols-2">
              {[...nav, { href: "/contact", label: "Contact" }].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={cx("block rounded-2xl px-4 py-3 font-bold", active(item.href) ? "bg-lavender" : "bg-white")}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
      </div>
    </header>
  );
}
