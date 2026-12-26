import Link from "next/link";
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
      {href && <Link href={href} className="py-2 text-lg font-semibold underline decoration-2 underline-offset-4 hover:decoration-4">{link}</Link>}
    </div>
  );
}

/** Banner at the top of every inner page: one flat colour, with the page's character standing on a shelf. */
export function PageHero({ title, text, mascot = "Bee", tone = "bg-sky", children }:
  { title: string; text?: string; mascot?: Kind; tone?: string; children?: ReactNode }) {
  return (
    <header className={tone}>
      <div className="container-page flex flex-col justify-between sm:flex-row sm:items-end sm:gap-8">
        <div className="max-w-3xl pb-2 pt-10 sm:self-center sm:py-14">
          <h1 className="text-4xl sm:text-6xl">{title}</h1>
          {text && <p className="mt-4 max-w-2xl text-lg sm:text-xl">{text}</p>}
          {children}
        </div>
        <Mascot kind={mascot} className="relative z-10 w-24 translate-y-[11%] shrink-0 self-end sm:mt-8 sm:w-48 lg:w-56" />
      </div>
      <div aria-hidden className="shelf" />
    </header>
  );
}

/** One row of choices that change the address. "Grupa" is in the label, so it is not repeated on every choice. */
export function Choices({ label, items }: { label: string; items: { href: string; text: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap items-center gap-2">
      <span className="mr-2 w-full font-semibold sm:w-24">{label}</span>
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={i.active ? "true" : undefined}
          className={cx("flex min-h-11 items-center rounded-full border px-4 font-medium", i.active ? "border-ink bg-ink text-white" : "border-ink/25 bg-white hover:border-ink")}>{i.text}</Link>
      ))}
    </nav>
  );
}
export const withoutGrupa = (name: string) => name.replace(/^Grupa\s+/i, "");

export function EmptyState({ title, text, mascot = "Bunny" }: { title: string; text?: string; mascot?: Kind }) {
  return (
    <div className="mx-auto max-w-md py-6 text-center">
      <Mascot kind={mascot} className="mx-auto w-28" />
      <h3 className="mt-3 text-2xl">{title}</h3>
      {text && <p className="mt-2 text-lg text-muted">{text}</p>}
    </div>
  );
}

export function Pagination({ page, totalPages, href }: { page: number; totalPages: number; href: (page: number) => string }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginare" className="mt-10 flex items-center justify-center gap-4">
      {page > 1 && <Link className="btn-secondary" href={href(page - 1)}>Înapoi</Link>}
      <span className="text-muted">Pagina {page} din {totalPages}</span>
      {page < totalPages && <Link className="btn-secondary" href={href(page + 1)}>Înainte</Link>}
    </nav>
  );
}
