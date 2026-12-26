import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Cloud, Star } from "@/components/illustrations/Decor";
import { Mascot } from "@/components/illustrations/Mascot";
import { cx } from "@/lib/format";
import type { Mascot as Kind } from "@/types";

export function Section({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  // Tinted sections float as rounded panels, like the rest of the design.
  const panel = className?.includes("bg-") && "mx-2 my-2 rounded-[2.5rem] sm:mx-4 sm:rounded-[3rem]";
  return <section id={id} className={cx("py-14 sm:py-20", panel, className)}><div className="container-page">{children}</div></section>;
}

export function Heading({ eyebrow, title, text, center = true }: { eyebrow?: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={cx("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className="mb-3 inline-block rounded-full bg-white px-4 py-1 text-sm font-extrabold text-violet ring-1 ring-lavender">{eyebrow}</p>}
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-lg text-muted">{text}</p>}
    </div>
  );
}

export function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return <div className="mt-10 text-center"><Link href={href} className="btn-secondary">{children} <ArrowRight className="size-4" aria-hidden /></Link></div>;
}

/** Banner at the top of every inner page. It reaches up behind the floating menu. */
export function PageHero({ title, text, mascot = "Bee", tone = "bg-sky-soft", children }:
  { title: string; text?: string; mascot?: Kind; tone?: string; children?: ReactNode }) {
  const words = title.split(" ");
  return (
    <header className={cx("relative -mt-24 overflow-hidden rounded-b-[2.5rem] pt-24 sm:rounded-b-[3.5rem]", tone)}>
      <div aria-hidden className="anim-blob absolute -left-24 -top-24 size-96 bg-white opacity-80 blur-3xl" />
      <div aria-hidden className="anim-blob absolute -bottom-40 right-[10%] size-[26rem] bg-lavender opacity-60 blur-3xl [animation-delay:-5s]" />
      <div aria-hidden className="anim-blob absolute -right-24 -top-10 size-80 bg-butter opacity-60 blur-3xl [animation-delay:-9s]" />
      <Cloud className="anim-drift absolute left-[45%] top-24 w-24 text-white" />
      <Star className="anim-twinkle absolute right-[30%] bottom-10 w-7 text-amber-300" />
      <div className="container-page relative flex items-center justify-between gap-8 py-12 sm:py-16">
        <div className="max-w-2xl">
          <h1 className="text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {words.map((word, i) => (
              <span key={i}>
                <span className={cx("anim-word", i > 0 && i === words.length - 1 && "text-gradient pb-1")} style={{ animationDelay: `${i * 60}ms` }}>{word}</span>{" "}
              </span>
            ))}
          </h1>
          {text && <p className="mt-4 text-lg text-muted sm:text-xl">{text}</p>}
          {children}
        </div>
        <div className="glass hidden shrink-0 rotate-3 !rounded-[3rem] p-6 sm:block"><Mascot kind={mascot} className="anim-bob w-36" /></div>
      </div>
    </header>
  );
}

/** Closing invitation shared by the home page and the content pages. */
export function VisitCta() {
  return (
    <Section>
      <div className="relative overflow-hidden rounded-[3rem] bg-gradient-to-br from-violet via-[#7a4fb5] to-[#b0447f] px-6 py-14 text-center text-white sm:py-20">
        <div aria-hidden className="anim-blob absolute -left-20 -top-24 size-80 bg-white/15" />
        <div aria-hidden className="anim-blob absolute -bottom-28 -right-16 size-96 bg-butter/25 [animation-delay:-6s]" />
        <Mascot kind="Bee" className="anim-bob absolute left-[6%] top-8 hidden w-28 md:block" />
        <Mascot kind="Bunny" className="anim-bob absolute bottom-6 right-[7%] hidden w-28 [animation-delay:-2s] md:block" />
        <h2 className="relative text-4xl sm:text-5xl">Veniți să ne cunoașteți</h2>
        <p className="relative mx-auto mt-4 max-w-md text-lg">O vizită spune mai mult decât orice pagină.</p>
        <Link href="/contact" className="btn-secondary relative mt-8 !px-8 !py-3.5 text-lg">Programați o vizită</Link>
      </div>
    </Section>
  );
}

export function EmptyState({ title, text, mascot = "Bunny" }: { title: string; text?: string; mascot?: Kind }) {
  return (
    <div className="card mx-auto max-w-md p-8 text-center">
      <Mascot kind={mascot} className="mx-auto w-28" />
      <h3 className="mt-3 text-xl">{title}</h3>
      {text && <p className="mt-2 text-muted">{text}</p>}
    </div>
  );
}

export function Pagination({ page, totalPages, href }: { page: number; totalPages: number; href: (page: number) => string }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginare" className="mt-10 flex items-center justify-center gap-4">
      {page > 1 && <Link className="btn-secondary btn-sm" href={href(page - 1)}>Înapoi</Link>}
      <span className="text-sm font-bold text-muted">Pagina {page} din {totalPages}</span>
      {page < totalPages && <Link className="btn-secondary btn-sm" href={href(page + 1)}>Înainte</Link>}
    </nav>
  );
}
