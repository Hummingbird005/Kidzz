import { EmptyState, PageHero } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { GroupSteps } from "@/features/public/cards";
import { api } from "@/services/server";
import type { GroupCard as Group } from "@/types";

export const metadata = { title: "Grupele noastre", description: "Grupele grădiniței, pe vârste.", alternates: { canonical: "/grupe" } };

export default async function Groups() {
  const groups = await api<Group[]>("groups");
  return (
    <>
      <PageHero title="Grupele noastre" text="Fiecare grupă are personajul ei, ritmul ei și oameni dragi care o însoțesc." mascot="Butterfly" tone="bg-lavender" />
      <section className="overflow-hidden pt-14 sm:pt-20">
        <div className="container-page max-lg:pb-14">
          {groups.length === 0 ? <div className="pb-14"><EmptyState title="Grupele vor apărea în curând" /></div> : <GroupSteps groups={groups} />}
        </div>
        {groups.length > 0 && <div aria-hidden className="shelf max-lg:hidden" />}
      </section>
      <VisitCta />
    </>
  );
}
