import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Mascot } from "@/components/illustrations/Mascot";
import { cx } from "@/lib/format";
import type { Mascot as Kind } from "@/types";

export function Section({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cx("py-14 sm:py-20", className)}><div className="container-page">{children}</div></section>;
}

/** Section title, with an optional link to the full page on the same line. */
export function Heading({ title, text, href, link }: { title: string; text?: string; href?: string; link?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 sm:mb-10">
      <div className="max-w-2xl">
        <h2 className="text-3xl sm:text-[2.75rem]">{title}</h2>
        {text && <p className="mt-3 text-lg opacity-85">{text}</p>}
      </div>
      {href && <Link href={href} className="group flex items-center gap-2 py-2 font-semibold underline decoration-2 underline-offset-4">{link} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /></Link>}
    </div>
  );
}

/** Banner at the top of every inner page: one flat colour, with the page's character standing on its edge. */
export function PageHero({ title, text, mascot = "Bee", tone = "bg-sky", children }:
  { title: string; text?: string; mascot?: Kind; tone?: string; children?: ReactNode }) {
  return (
    <header className={cx("overflow-hidden", tone)}>
      <div className="container-page flex items-end justify-between gap-8">
        <div className="max-w-3xl self-center py-12 sm:py-16">
          <h1 className="text-4xl sm:text-6xl">{title}</h1>
          {text && <p className="mt-4 max-w-2xl text-lg sm:text-xl">{text}</p>}
          {children}
        </div>
        <Mascot kind={mascot} className="-mb-10 mt-8 hidden w-60 shrink-0 sm:block lg:w-72" />
      </div>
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
