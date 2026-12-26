import { Reveal } from "@/animations/motion";
import { Icon } from "@/components/ui/Icon";
import { cx, hhmm } from "@/lib/format";
import type { ScheduleActivity } from "@/types";

const tones = ["bg-butter", "bg-peach", "bg-sky", "bg-mint", "bg-lavender", "bg-pink"];

export function Timeline({ activities }: { activities: ScheduleActivity[] }) {
  return (
    <ol className="relative mx-auto max-w-2xl before:absolute before:bottom-6 before:left-7 before:top-6 before:w-1 before:rounded-full before:bg-lavender">
      {activities.map((a, i) => (
        <li key={a.id} className="relative pb-4 last:pb-0">
          <Reveal delay={Math.min(i * 0.04, 0.25)} className="flex gap-4">
            <span className={cx("relative grid size-15 shrink-0 place-items-center rounded-full ring-4 ring-cream", tones[i % tones.length])}>
              <Icon name={a.icon} className="size-6" />
            </span>
            <div className="card flex-1 px-5 py-4">
              <p className="text-sm font-extrabold text-violet">{hhmm(a.startTime)}{a.endTime && ` – ${hhmm(a.endTime)}`}</p>
              <h3 className="text-xl">{a.title}</h3>
              {a.description && <p className="mt-1 text-muted">{a.description}</p>}
            </div>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}
