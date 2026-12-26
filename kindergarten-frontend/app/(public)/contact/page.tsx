import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageHero, Section } from "@/components/ui/Section";
import { ContactForm } from "@/features/public/ContactForm";
import { getSettings } from "@/services/server";

export const metadata = { title: "Contact", description: "Adresa, telefonul, emailul și formularul de contact.", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const s = await getSettings();
  const rows = [
    { icon: MapPin, label: "Adresă", value: s["contact.address"] },
    { icon: Phone, label: "Telefon", value: s["contact.phone"], href: `tel:${s["contact.phone"].replace(/\s/g, "")}` },
    { icon: Mail, label: "Email", value: s["contact.email"], href: `mailto:${s["contact.email"]}` },
    { icon: Clock, label: "Program", value: s["contact.hours"] },
  ];
  return (
    <>
      <PageHero title="Contact" text="Scrieți-ne sau sunați-ne. Ne bucurăm să vă primim în vizită." mascot="Bee" tone="bg-sky" />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <ul className="min-w-0 border-t-2 border-ink">
            {rows.map(({ icon: Glyph, ...row }) => (
              <li key={row.label} className="flex items-start gap-5 border-b border-ink/15 py-5">
                <Glyph className="mt-1 size-6 shrink-0 text-brand" aria-hidden />
                <div className="min-w-0 break-words"><h2 className="font-sans text-base font-normal tracking-normal text-muted">{row.label}</h2>
                  {row.href ? <a href={row.href} className="font-display text-xl font-semibold hover:underline">{row.value}</a> : <p className="font-display text-xl font-semibold">{row.value}</p>}</div>
              </li>
            ))}
            {s["contact.mapUrl"] && <li className="pt-6"><a href={s["contact.mapUrl"]} target="_blank" rel="noopener noreferrer" className="btn-secondary"><MapPin className="size-4" aria-hidden />Deschide harta</a></li>}
          </ul>
          <ContactForm />
        </div>
      </Section>
    </>
  );
}
