import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Cloud, Star, Wave } from "@/components/illustrations/Decor";
import { Mascot } from "@/components/illustrations/Mascot";
import { cx } from "@/lib/format";
import type { Mascot as Kind } from "@/types";

export function Section({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cx("py-14 sm:py-20", className)}><div className="container-page">{children}</div></section>;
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

/** Banner at the top of every inner page. */
export function PageHero({ title, text, mascot = "Bee", tone = "bg-sky-soft", children }:
  { title: string; text?: string; mascot?: Kind; tone?: string; children?: ReactNode }) {
  return (
    <header className={cx("relative overflow-hidden pt-12 sm:pt-16", tone)}>
      <Cloud className="anim-drift absolute -left-6 top-8 w-32 text-white" />
      <Star className="anim-twinkle absolute right-[30%] top-6 w-6 text-amber-300" />
      <div className="container-page relative flex items-center justify-between gap-6 pb-6">
        <div className="anim-rise max-w-2xl">
          <h1 className="text-4xl sm:text-5xl">{title}</h1>
          {text && <p className="mt-4 text-lg text-muted">{text}</p>}
          {children}
        </div>
        <Mascot kind={mascot} className="anim-bob hidden w-44 shrink-0 sm:block" />
      </div>
      <Wave className="text-cream" />
    </header>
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
