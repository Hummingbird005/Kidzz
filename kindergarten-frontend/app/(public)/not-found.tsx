import Link from "next/link";
import { PageHero, Section } from "@/components/ui/Section";

export default function NotFound() {
  return (
    <>
      <PageHero title="Pagina nu a fost găsită" text="Poate a fost mutată sau adresa are o literă greșită." mascot="Bunny" tone="bg-mint" />
      <Section>
        <h2 className="text-3xl">Încercați de aici</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">Pagina principală</Link>
          <Link href="/grupe" className="btn-secondary">Grupele</Link>
          <Link href="/noutati" className="btn-secondary">Noutățile</Link>
          <Link href="/contact" className="btn-secondary">Contact</Link>
        </div>
      </Section>
    </>
  );
}
