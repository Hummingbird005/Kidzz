"use client";
import { ArrowRight, CalendarHeart, Smile, Sparkles } from "lucide-react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { Star } from "@/components/illustrations/Decor";
import { HeroScene } from "@/components/illustrations/HeroScene";

interface Props {
  eyebrow: string; title: string; text: string; image?: string;
  ages: string | null; event: { title: string; date: string } | null;
}

export function Hero({ eyebrow, title, text, image, ages, event }: Props) {
  const { scrollY } = useScroll();
  const artY = useTransform(scrollY, [0, 600], [0, 90]);
  const blobY = useTransform(scrollY, [0, 600], [0, -120]);
  // The artwork leans gently towards the pointer. MotionConfig switches this off for reduced motion.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 60, damping: 15 });
  const y = useSpring(py, { stiffness: 60, damping: 15 });

  const words = title.split(" ");
  const highlight = Math.max(0, words.length - 2);

  return (
    <section className="relative -mt-24 overflow-hidden pt-24"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        px.set((e.clientX / window.innerWidth - 0.5) * 28);
        py.set((e.clientY / window.innerHeight - 0.5) * 20);
      }}>
      <motion.div aria-hidden style={{ y: blobY }} className="pointer-events-none absolute inset-0">
        <div className="anim-blob absolute -left-[10%] -top-[10%] size-[32rem] bg-butter opacity-70 blur-3xl" />
        <div className="anim-blob absolute -right-[8%] top-[5%] size-[34rem] bg-lavender opacity-80 blur-3xl [animation-delay:-4s]" />
        <div className="anim-blob absolute bottom-[-20%] left-[30%] size-[30rem] bg-pink opacity-60 blur-3xl [animation-delay:-8s]" />
        <div className="anim-blob absolute bottom-[-10%] left-[-5%] size-[24rem] bg-mint opacity-70 blur-3xl [animation-delay:-11s]" />
      </motion.div>

      <div className="container-page relative grid !max-w-7xl items-center gap-6 py-10 lg:min-h-[calc(100dvh-6rem)] lg:grid-cols-[1.1fr_1fr] lg:py-6">
        <div className="text-center lg:text-left">
          <p className="glass inline-flex items-center gap-2 !rounded-full px-4 py-1.5 font-extrabold text-violet">
            <Sparkles className="size-4" aria-hidden /> {eyebrow}
          </p>
          <h1 className="mt-6 text-[2.75rem] leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl">
            {words.map((word, i) => (
              <span key={i}>
                <span className={`anim-word ${i >= highlight ? "text-gradient pb-1" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>{word}</span>{" "}
              </span>
            ))}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted sm:text-xl lg:mx-0">{text}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4 lg:justify-start">
            <Link href="/despre-noi" className="btn-primary group !px-8 !py-3.5 text-lg">
              Descoperă grădinița <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link href="/grupe" className="btn-secondary !px-8 !py-3.5 text-lg">Vezi grupele</Link>
          </div>
        </div>

        <motion.div style={{ y: artY }}>
          <motion.div style={{ x, y }} className="relative">
            <HeroScene image={image} />
            {ages && (
              <div className="glass anim-bob absolute -left-1 bottom-[24%] hidden items-center gap-3 p-3 pr-5 sm:flex">
                <span className="grid size-11 place-items-center rounded-2xl bg-mint"><Smile className="size-6" aria-hidden /></span>
                <p className="leading-tight"><span className="block text-xs font-bold text-muted">Copii de</span><span className="font-display text-lg font-extrabold">{ages}</span></p>
              </div>
            )}
            {event && (
              <Link href="/evenimente" className="glass anim-bob absolute -right-1 -bottom-[5%] flex max-w-[16rem] items-center gap-3 p-3 pr-5 [animation-delay:-2.5s]">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-peach"><CalendarHeart className="size-6" aria-hidden /></span>
                <span className="min-w-0 leading-tight"><span className="block text-xs font-bold text-muted">Urmează · {event.date}</span><span className="line-clamp-2 font-extrabold">{event.title}</span></span>
              </Link>
            )}
            <Star className="anim-twinkle absolute right-[4%] top-[2%] w-10 text-amber-300" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export function Marquee({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  // Enough copies to be wider than any screen; only the first is read by assistive technology.
  const half = Array.from({ length: Math.max(2, Math.ceil(12 / items.length)) }, () => items).flat();
  return (
    <div className="relative z-10 overflow-x-clip py-2">
    <div className="marquee -mx-2 -rotate-1 overflow-hidden bg-violet py-4 text-white shadow-lift">
      <ul className="sr-only" aria-label="Valorile noastre">{items.map((v) => <li key={v}>{v}</li>)}</ul>
      <div aria-hidden className="anim-marquee flex w-max">
        {[...half, ...half].map((v, i) => (
          <span key={i} className="flex items-center gap-8 pr-8 font-display text-2xl font-extrabold">{v}<Star className="w-5 text-amber-300" /></span>
        ))}
      </div>
    </div>
    </div>
  );
}
