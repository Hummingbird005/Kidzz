"use client";
import { Menu, X } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { cx } from "@/lib/format";
import { nav } from "./nav";

/** A bar across the top while the page behind the pressed link is on its way. */
function Pending() {
  return useLinkStatus().pending ? <span role="status" aria-label="Se încarcă" className="anim-pending fixed inset-x-0 top-0 h-1 bg-coral" /> : null;
}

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
    <header className={cx("sticky top-0 z-40 border-b bg-white transition-colors", scrolled || open ? "border-ink/12" : "border-transparent")}>
      <div className="container-page flex h-18 items-center justify-between gap-4">
        <Link href="/" aria-label={`${name} – pagina principală`}><Logo name={name} src={logo} /><Pending /></Link>
        <nav aria-label="Meniu principal" className="hidden items-center gap-1 xl:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined}
              className={cx("border-b-3 px-2.5 py-2 font-medium transition-colors hover:border-ink/25", active(item.href) ? "border-coral hover:border-coral" : "border-transparent")}>
              {item.label}<Pending />
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/contact" className="btn-primary btn-sm !hidden sm:!inline-flex">Contact<Pending /></Link>
          <button type="button" className="grid size-11 place-items-center rounded-xl xl:hidden"
            aria-expanded={open} aria-controls="meniu-mobil" aria-label={open ? "Închide meniul" : "Deschide meniul"} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>
        {open && (
          <nav id="meniu-mobil" aria-label="Meniu mobil" className="anim-menu xl:hidden">
            <ul className="container-page grid max-h-[75vh] overflow-y-auto pb-5 sm:grid-cols-2">
              {[...nav, { href: "/contact", label: "Contact" }].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={cx("block border-b border-ink/12 py-3.5 font-display text-xl font-semibold", active(item.href) && "text-brand")}>{item.label}<Pending /></Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
    </header>
  );
}
