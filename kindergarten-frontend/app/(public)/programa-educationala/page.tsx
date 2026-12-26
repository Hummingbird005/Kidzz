import { FileDown } from "lucide-react";
import { Heading, PageHero, Section, VisitCta } from "@/components/ui/Section";
import { Curriculum } from "@/features/public/Curriculum";
import { api } from "@/services/server";
import type { Curriculum as Data, PublicDocument } from "@/types";

export const metadata = { title: "Programa educațională", description: "Domeniile de dezvoltare și activitățile educaționale.", alternates: { canonical: "/programa-educationala" } };

export default async function CurriculumPage() {
  const [data, documents] = await Promise.all([api<Data>("educational-programs"), api<PublicDocument[]>("documents")]);
  return (
    <>
      <PageHero title="Programa educațională" text="Alegeți un domeniu pentru a vedea activitățile care îl dezvoltă." mascot="Bear" tone="bg-mint-soft" />
      <Section><Curriculum categories={data.categories} programs={data.programs} /></Section>
      {documents.length > 0 && (
        <Section className="bg-sky-soft">
          <Heading title="Documente utile" />
          <ul className="mx-auto grid max-w-3xl gap-4">
            {documents.map((d) => (
              <li key={d.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
                <div><h3 className="text-lg">{d.title}</h3>{d.description && <p className="text-sm text-muted">{d.description}</p>}</div>
                <a href={d.url} target="_blank" rel="noopener" className="btn-secondary btn-sm"><FileDown className="size-4" aria-hidden />Deschide PDF</a>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <VisitCta />
    </>
  );
}
