import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageHero, Section } from "@/components/ui/Section";
import { ContactForm } from "@/features/public/ContactForm";
import { getSettings } from "@/services/server";

export const metadata = { title: "Contact", description: "Adresa, telefonul, emailul și formularul de contact.", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const s = await getSettings();
  const rows = [
    { icon: MapPin, label: "Adresă", value: s["contact.address"], tone: "bg-mint" },
    { icon: Phone, label: "Telefon", value: s["contact.phone"], href: `tel:${s["contact.phone"].replace(/\s/g, "")}`, tone: "bg-peach" },
    { icon: Mail, label: "Email", value: s["contact.email"], href: `mailto:${s["contact.email"]}`, tone: "bg-sky" },
    { icon: Clock, label: "Program", value: s["contact.hours"], tone: "bg-butter" },
  ];
  return (
    <>
      <PageHero title="Contact" text="Scrieți-ne sau sunați-ne. Ne bucurăm să vă primim în vizită." mascot="Bee" tone="bg-sky-soft" />
      <Section>
        <div className="grid gap-8 lg:grid-cols-2">
          <ul className="min-w-0 space-y-4">
            {rows.map(({ icon: Glyph, ...row }) => (
              <li key={row.label} className="card flex items-center gap-4 p-5">
                <span className={`grid size-13 shrink-0 place-items-center rounded-2xl ${row.tone}`}><Glyph className="size-6" aria-hidden /></span>
                <div className="min-w-0 break-words"><h2 className="text-sm font-bold text-muted">{row.label}</h2>
                  {row.href ? <a href={row.href} className="text-lg font-extrabold hover:underline">{row.value}</a> : <p className="text-lg font-extrabold">{row.value}</p>}</div>
              </li>
            ))}
            {s["contact.mapUrl"] && <li><a href={s["contact.mapUrl"]} target="_blank" rel="noopener noreferrer" className="btn-secondary"><MapPin className="size-4" aria-hidden />Deschide harta</a></li>}
          </ul>
          <ContactForm />
        </div>
      </Section>
    </>
  );
}
