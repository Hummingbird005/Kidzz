"use client";
import { Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Cloud, Flower, Star } from "@/components/illustrations/Decor";
import { Mascot } from "@/components/illustrations/Mascot";
import { Icon } from "@/components/ui/Icon";
import { cx, hhmm } from "@/lib/format";
import type { Mascot as Kind, ScheduleActivity } from "@/types";

const SECONDS = 4;
const cast: Kind[] = ["Bee", "Bunny", "Butterfly", "Ladybug", "Bear"];

const lessMotion = "(prefers-reduced-motion: reduce)";
const watchMotion = (changed: () => void) => {
  const query = window.matchMedia(lessMotion);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Sky colours follow the hour of the activity: morning, noon, afternoon, rest. */
function sky(time: string, icon: string) {
  if (icon === "moon") return "from-[#cfc6f5] to-[#f0ecfd]";
  const hour = Number(time.slice(0, 2));
  return hour < 9 ? "from-[#ffd3ba] to-[#fff6d9]" : hour < 12 ? "from-[#bfe0f7] to-[#e6f7ee]" : hour < 15 ? "from-[#a9d3f2] to-[#fff6d9]" : "from-[#f9c9da] to-[#ffeee4]";
}

/** An animated "film" of the day, drawn live from the timetable in the CMS. */
export function DayStory({ activities }: { activities: ScheduleActivity[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.35 });
  // The server cannot know the preference, so it and the first client render assume "no preference".
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia(lessMotion).matches, () => false);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<boolean | null>(null);
  // Plays by itself unless the visitor asked for less motion; their own choice always wins.
  const playing = chosen ?? !reduced;
  const running = playing && visible;
  const current = activities[index % activities.length];

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % activities.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [running, index, activities.length]);

  const progress = activities.length > 1 ? index / (activities.length - 1) : 0.5;
  const night = current.icon === "moon";

  return (
    <div ref={ref} className="overflow-hidden rounded-[1.25rem] border border-ink/12 bg-white text-ink">
      <div className={cx("relative h-[26rem] overflow-hidden bg-gradient-to-b transition-colors duration-1000 sm:h-[30rem]", sky(current.startTime, current.icon))}>
        {/* Sun (or moon) crossing the sky as the day goes on. */}
        <motion.span aria-hidden className={cx("absolute size-20 rounded-full", night ? "bg-white shadow-[0_0_50px_#fff]" : "bg-amber-300 shadow-[0_0_60px_#ffd45c]")}
          animate={{ left: `${6 + progress * 80}%`, top: `${20 - Math.sin(progress * Math.PI) * 14}%` }} transition={{ duration: 1.2, ease: "easeInOut" }} />
        <Cloud className="anim-drift absolute left-[8%] top-[22%] w-32 text-white" />
        <Cloud className="anim-drift absolute right-[12%] top-[12%] w-24 text-white/80 [animation-delay:-5s]" />
        {night && [[12, 10], [34, 6], [58, 16], [76, 8], [90, 24]].map(([left, top]) => (
          <span key={left} aria-hidden className="absolute w-4" style={{ left: `${left}%`, top: `${top}%` }}><Star className="anim-twinkle w-4 text-white" /></span>
        ))}
        <svg aria-hidden viewBox="0 0 1000 200" preserveAspectRatio="none" className="absolute bottom-0 h-40 w-full">
          <path d="M0 200V90Q220 10 480 80T1000 60V200z" fill="#a8dfc4" />
          <path d="M0 200V140Q260 70 520 130T1000 115V200z" fill="#8fd3b4" />
        </svg>
        <Flower className="absolute bottom-6 left-[6%] w-10 text-pink" />
        <Flower className="absolute bottom-10 right-[8%] w-8 text-white" />

        <AnimatePresence mode="wait">
          <motion.div key={current.id} className="absolute inset-0 flex flex-col items-center justify-end gap-3 px-4 pb-6 sm:flex-row sm:items-end sm:justify-center sm:gap-10 sm:pb-10"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <motion.div initial={{ x: -90, rotate: -12 }} animate={{ x: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 90, damping: 11 }}>
              <Mascot kind={cast[index % cast.length]} className="anim-bob w-36 sm:w-56" />
            </motion.div>
            <motion.div initial={{ y: 40, scale: 0.92 }} animate={{ y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 120, damping: 13, delay: 0.1 }}
              className="w-full max-w-sm rounded-[1.25rem] bg-white p-5 sm:mb-8 sm:p-6">
              <p className="flex items-center gap-3 text-brand">
                <span className="grid size-11 place-items-center rounded-xl bg-butter text-ink"><Icon name={current.icon} className="size-6" /></span>
                <span className="font-display text-4xl font-bold">{hhmm(current.startTime)}</span>
              </p>
              <h3 className="mt-2 text-2xl">{current.title}</h3>
              <p className="mt-1 text-muted">{current.description}</p>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-3 p-4">
        <button type="button" onClick={() => setChosen(!playing)} aria-label={playing ? "Oprește povestea" : "Pornește povestea"}
          className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white hover:bg-brand-dark">
          {playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
        </button>
        <ol className="flex flex-1 gap-1.5">
          {activities.map((a, i) => (
            <li key={a.id} className="flex-1">
              <button type="button" onClick={() => setIndex(i)} aria-current={i === index ? "step" : undefined}
                aria-label={`${hhmm(a.startTime)} ${a.title}`} className="block w-full cursor-pointer py-3">
                <span className="block h-2 overflow-hidden rounded-full bg-lavender">
                  {i < index && <span className="block h-full bg-brand" />}
                  {i === index && <motion.span key={`${index}-${running}`} className="block h-full origin-left bg-brand"
                    initial={{ scaleX: running ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: running ? SECONDS : 0, ease: "linear" }} />}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
