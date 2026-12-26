import { Reveal } from "@/animations/motion";
import { EmptyState, PageHero, Section, VisitCta } from "@/components/ui/Section";
import { GroupCard } from "@/features/public/cards";
import { api } from "@/services/server";
import type { GroupCard as Group } from "@/types";

export const metadata = { title: "Grupele noastre", description: "Grupele grădiniței, pe vârste.", alternates: { canonical: "/grupe" } };

export default async function Groups() {
  const groups = await api<Group[]>("groups");
  return (
    <>
      <PageHero title="Grupele noastre" text="Fiecare grupă are personajul ei, ritmul ei și oameni dragi care o însoțesc." mascot="Butterfly" tone="bg-lavender-soft" />
      <Section>
        {groups.length === 0 ? <EmptyState title="Grupele vor apărea în curând" /> : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g, i) => <li key={g.id}><Reveal delay={(i % 3) * 0.08} className="h-full"><GroupCard group={g} /></Reveal></li>)}
          </ul>
        )}
      </Section>
      <VisitCta />
    </>
  );
}
