import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Wave } from "@/components/illustrations/Decor";
import { Logo } from "@/components/ui/Logo";
import type { Settings } from "@/types";
import { nav } from "./nav";

export function PublicFooter({ settings }: { settings: Settings }) {
  const social = [["Facebook", settings["social.facebook"]], ["Instagram", settings["social.instagram"]], ["YouTube", settings["social.youtube"]]].filter(([, url]) => url);
  return (
    <footer className="mt-10">
      <Wave className="text-lavender-soft" />
      <div className="bg-lavender-soft pb-8 pt-4">
        <div className="container-page grid gap-10 md:grid-cols-3">
          <div>
            <Logo name={settings["site.name"]} src={settings["site.logo"]} />
            <p className="mt-4 text-muted">{settings["footer.text"]}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {social.map(([label, url]) => <li key={label}><a className="btn-secondary btn-sm" href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-4 text-lg">Contact</h2>
            <ul className="space-y-3 text-muted">
              <li className="flex gap-3"><MapPin className="size-5 shrink-0 text-violet" aria-hidden />{settings["contact.address"]}</li>
              <li className="flex gap-3"><Phone className="size-5 shrink-0 text-violet" aria-hidden /><a href={`tel:${settings["contact.phone"]?.replace(/\s/g, "")}`}>{settings["contact.phone"]}</a></li>
              <li className="flex gap-3"><Mail className="size-5 shrink-0 text-violet" aria-hidden /><a href={`mailto:${settings["contact.email"]}`}>{settings["contact.email"]}</a></li>
              <li className="flex gap-3"><Clock className="size-5 shrink-0 text-violet" aria-hidden />{settings["contact.hours"]}</li>
            </ul>
          </div>
          <nav aria-label="Linkuri rapide">
            <h2 className="mb-4 text-lg">Linkuri rapide</h2>
            <ul className="grid grid-cols-2 gap-2 text-muted">
              {[...nav, { href: "/contact", label: "Contact" }].map((i) => <li key={i.href}><Link className="hover:text-violet hover:underline" href={i.href}>{i.label}</Link></li>)}
            </ul>
          </nav>
        </div>
        <div className="container-page mt-10 flex flex-col gap-3 border-t border-ink/10 pt-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {settings["site.name"]}</p>
          <p className="flex flex-wrap gap-4">
            <Link className="hover:underline" href="/politica-de-confidentialitate">Politica de confidențialitate</Link>
            <Link className="hover:underline" href="/politica-cookies">Politica de cookie-uri</Link>
            <Link className="hover:underline" href="/admin">Administrare</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
