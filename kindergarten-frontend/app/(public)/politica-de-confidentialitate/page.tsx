import { PageHero, Section } from "@/components/ui/Section";
import { getSettings } from "@/services/server";

export const metadata = { title: "Politica de confidențialitate", alternates: { canonical: "/politica-de-confidentialitate" } };

export default async function Legal() {
  const settings = await getSettings();
  return (
    <>
      <PageHero title="Politica de confidențialitate" mascot="Bunny" tone="bg-lavender" />
      <Section><div className="max-w-3xl text-lg whitespace-pre-line leading-relaxed">{settings["legal.privacy"]}</div></Section>
    </>
  );
}
