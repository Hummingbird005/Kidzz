import { FileDown } from "lucide-react";
import { Heading, PageHero, Section } from "@/components/ui/Section";
import { VisitCta } from "@/features/public/VisitCta";
import { Curriculum } from "@/features/public/Curriculum";
import { api } from "@/services/server";
import type { Curriculum as Data, PublicDocument } from "@/types";

export const metadata = { title: "Programa educațională", description: "Domeniile de dezvoltare și activitățile educaționale.", alternates: { canonical: "/programa-educationala" } };

export default async function CurriculumPage() {
  const [data, documents] = await Promise.all([api<Data>("educational-programs"), api<PublicDocument[]>("documents")]);
  return (
    <>
      <PageHero title="Ce învățăm" text="Programa educațională, pe domenii. Alegeți unul pentru a vedea activitățile care îl dezvoltă." mascot="Bear" tone="bg-mint" />
      <Section><Curriculum categories={data.categories} programs={data.programs} /></Section>
      {documents.length > 0 && (
        <Section className="bg-sky-soft">
          <Heading title="Documente utile" />
          <ul className="grid gap-4 lg:grid-cols-2">
            {documents.map((d) => (
              <li key={d.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
                <div><h3 className="text-lg">{d.title}</h3>{d.description && <p className="text-muted">{d.description}</p>}</div>
                <a href={d.url} target="_blank" rel="noopener" className="btn-secondary"><FileDown className="size-4" aria-hidden />Deschide PDF</a>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <VisitCta />
    </>
  );
}
