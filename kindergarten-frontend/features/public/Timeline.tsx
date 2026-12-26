import { Icon } from "@/components/ui/Icon";
import { hhmm } from "@/lib/format";
import type { ScheduleActivity } from "@/types";

export function Timeline({ activities }: { activities: ScheduleActivity[] }) {
  return (
    <ol className="border-t-2 border-ink">
      {activities.map((a) => (
        <li key={a.id} className="grid grid-cols-[5.5rem_1fr] gap-x-4 border-b border-ink/15 py-5 sm:grid-cols-[12rem_1fr_auto] sm:gap-x-8">
          <p className="font-display text-2xl font-semibold leading-tight">{hhmm(a.startTime)}{a.endTime && <span className="block text-lg font-normal text-muted sm:inline"> – {hhmm(a.endTime)}</span>}</p>
          <div>
            <h3 className="text-xl leading-tight sm:text-2xl">{a.title}</h3>
            {a.description && <p className="mt-1 text-lg text-muted">{a.description}</p>}
          </div>
          <Icon name={a.icon} className="hidden size-7 self-center text-brand sm:block" />
        </li>
      ))}
    </ol>
  );
}
