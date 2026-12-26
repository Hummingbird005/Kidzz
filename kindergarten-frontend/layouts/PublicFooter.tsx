import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import type { Settings } from "@/types";
import { nav } from "./nav";

export function PublicFooter({ settings }: { settings: Settings }) {
  const social = [["Facebook", settings["social.facebook"]], ["Instagram", settings["social.instagram"]], ["YouTube", settings["social.youtube"]]].filter(([, url]) => url);
  return (
    <footer className="bg-ink text-white">
      <div className="pb-8 pt-14">
        <div className="container-page grid gap-10 md:grid-cols-[1.1fr_1fr_1fr]">
          <div>
            <Logo name={settings["site.name"]} src={settings["site.logo"]} />
            <p className="mt-4 text-white/80">{settings["footer.text"]}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {social.map(([label, url]) => <li key={label}><a className="btn btn-sm border border-white/50 hover:bg-white hover:text-ink" href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-4 text-xl">Contact</h2>
            <ul className="space-y-3 text-white/80">
              <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-butter" aria-hidden />{settings["contact.address"]}</li>
              <li className="flex gap-3"><Phone className="size-5 shrink-0 text-butter" aria-hidden /><a href={`tel:${settings["contact.phone"]?.replace(/\s/g, "")}`}>{settings["contact.phone"]}</a></li>
              <li className="flex gap-3"><Mail className="size-5 shrink-0 text-butter" aria-hidden /><a href={`mailto:${settings["contact.email"]}`}>{settings["contact.email"]}</a></li>
              <li className="flex gap-3"><Clock className="size-5 shrink-0 text-butter" aria-hidden />{settings["contact.hours"]}</li>
            </ul>
          </div>
          <nav aria-label="Linkuri rapide">
            <h2 className="mb-4 text-xl">Linkuri rapide</h2>
            <ul className="grid grid-cols-2 gap-2 text-white/80">
              {[...nav, { href: "/contact", label: "Contact" }].map((i) => <li key={i.href}><Link className="hover:text-white hover:underline" href={i.href}>{i.label}</Link></li>)}
            </ul>
          </nav>
        </div>
        <div className="container-page mt-10"><div className="flex flex-col gap-3 border-t border-white/20 pt-6 text-sm text-white/80 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {settings["site.name"]}</p>
          <p className="flex flex-wrap gap-4">
            <Link className="hover:underline" href="/politica-de-confidentialitate">Politica de confidențialitate</Link>
            <Link className="hover:underline" href="/politica-cookies">Politica de cookie-uri</Link>
            <Link className="hover:underline" href="/admin">Administrare</Link>
          </p>
        </div></div>
      </div>
    </footer>
  );
}
