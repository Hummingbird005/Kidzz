import { Mascot } from "@/components/illustrations/Mascot";

export function Logo({ name, src }: { name: string; src?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      {src
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt="" className="size-11 rounded-2xl object-contain" />
        : <span className="grid size-11 place-items-center rounded-2xl bg-butter"><Mascot kind="Bee" className="size-10" /></span>}
      <span className="font-display text-lg font-extrabold leading-tight">{name}</span>
    </span>
  );
}
