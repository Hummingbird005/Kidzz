"use client";
import { Play } from "lucide-react";
import { useState } from "react";
import type { Video } from "@/types";

/** External players load only after a click, so no third-party request happens without the visitor asking. */
export function VideoList({ videos }: { videos: Video[] }) {
  const [active, setActive] = useState<number[]>([]);
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {videos.map((v) => (
        <li key={v.id} className="card overflow-hidden">
          <div className="aspect-video bg-ink">
            {v.provider === "File" ? <video controls preload="metadata" src={v.url ?? undefined} className="h-full w-full" />
              : active.includes(v.id) ? (
                <iframe title={v.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="h-full w-full" referrerPolicy="strict-origin-when-cross-origin"
                  src={v.provider === "YouTube" ? `https://www.youtube-nocookie.com/embed/${v.externalId}?autoplay=1` : `https://player.vimeo.com/video/${v.externalId}?autoplay=1&dnt=1`} />
              ) : (
                <button type="button" onClick={() => setActive([...active, v.id])} className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-3 text-white">
                  <span className="grid size-16 place-items-center rounded-full bg-white text-brand"><Play className="size-7" aria-hidden /></span>
                  <span className="text-sm font-semibold">Redă de pe {v.provider} (se aplică politica furnizorului)</span>
                </button>
              )}
          </div>
          <p className="p-4 font-bold">{v.title}</p>
        </li>
      ))}
    </ul>
  );
}
