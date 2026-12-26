import Link from "next/link";
import { EmptyState, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { DayStory } from "@/features/public/DayStory";
import { Timeline } from "@/features/public/Timeline";
import { cx } from "@/lib/format";
import { api } from "@/services/server";
import type { GroupCard, Schedule } from "@/types";

export const metadata = { title: "Programul zilnic", description: "Cum arată o zi la grădiniță.", alternates: { canonical: "/program-zilnic" } };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ grupa?: string }> }) {
  const { grupa } = await searchParams;
  const groups = await api<GroupCard[]>("groups");
  const selected = groups.find((g) => g.slug === grupa);
  const schedule = await api<Schedule | null>(`schedules${selected ? `?groupId=${selected.id}` : ""}`);
  return (
    <>
      <PageHero title="Programul zilnic" text="Rutina oferă siguranță, iar joaca umple fiecare ceas cu bucurie." mascot="Bee" tone="bg-butter" />
      <Section>
        {groups.length > 0 && (
          <nav aria-label="Alege grupa" className="mb-8 flex flex-wrap gap-2">
            {[{ slug: "", name: "Program general" }, ...groups].map((g) => (
              <Link key={g.slug} href={g.slug ? `/program-zilnic?grupa=${g.slug}` : "/program-zilnic"} aria-current={(selected?.slug ?? "") === g.slug ? "true" : undefined}
                className={cx("rounded-full px-4 py-2 font-medium border border-ink/25", (selected?.slug ?? "") === g.slug ? "border-ink bg-ink text-white" : "bg-white")}>{g.name}</Link>
            ))}
          </nav>
        )}
        {selected && schedule?.isGeneral && <p className="mb-6 text-lg text-muted">{selected.name} urmează programul general.</p>}
        {!schedule || schedule.activities.length === 0 ? <EmptyState title="Programul va fi publicat în curând" mascot="Bee" /> : (
          <>
            <DayStory key={selected?.slug ?? ""} activities={schedule.activities} />
            <h2 className="mb-6 mt-16 text-3xl sm:text-[2.75rem]">Pe ore</h2>
            <Timeline activities={schedule.activities} />
          </>
        )}
      </Section>
      <VisitCta />
    </>
  );
}
