import { Phone } from "lucide-react";
import Link from "next/link";
import { Mascot } from "@/components/illustrations/Mascot";
import { getSettings } from "@/services/server";

/** Closing invitation shared by the home page and the content pages. */
export async function VisitCta() {
  const s = await getSettings();
  return (
    <section className="bg-peach">
      <div className="container-page grid items-end gap-6 pt-14 sm:pt-16 lg:grid-cols-[1.1fr_1fr]">
        <div className="lg:pb-16">
          <h2 className="text-4xl sm:text-5xl">Veniți să ne cunoașteți</h2>
          <p className="mt-4 max-w-md text-lg">Scrieți-ne sau sunați-ne și stabilim împreună când.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className="btn-primary">Programați o vizită</Link>
            {s["contact.phone"] && <a href={`tel:${s["contact.phone"].replace(/\s/g, "")}`} className="btn-secondary"><Phone className="size-4" aria-hidden />{s["contact.phone"]}</a>}
          </div>
        </div>
        <div aria-hidden className="relative z-10 flex items-end justify-center lg:justify-end">
          {(["Bunny", "Bear", "Ladybug", "Bee"] as const).map((k, i) => <Mascot key={k} kind={k} className={i === 1 ? "-mx-2 w-[34%] max-w-56 translate-y-[11%]" : "-mx-1 w-[24%] max-w-36 translate-y-[11%]"} />)}
        </div>
      </div>
      <div aria-hidden className="shelf" />
    </section>
  );
}
