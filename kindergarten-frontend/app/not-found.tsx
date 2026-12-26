import Link from "next/link";
import { Mascot } from "@/components/illustrations/Mascot";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <Mascot kind="Bunny" className="mx-auto w-44" />
        <h1 className="mt-4 text-4xl">Pagina nu a fost găsită</h1>
        <p className="mt-3 text-muted">Iepurașul a căutat peste tot, dar pagina nu este aici.</p>
        <Link href="/" className="btn-primary mt-6">Înapoi acasă</Link>
      </div>
    </main>
  );
}
