import { Cloud, Flower, Rainbow, Star } from "./Decor";
import { Mascot } from "./Mascot";
import type { Image } from "@/types";

/** The hero artwork: the mascot family in a garden, optionally framing a photo chosen in the CMS. */
export function HeroScene({ image }: { image?: string | Image["url"] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-lg" aria-hidden={image ? undefined : true}>
      <div className="absolute inset-[6%] rounded-[42%_58%_55%_45%/48%_44%_56%_52%] bg-gradient-to-br from-sky via-lavender to-pink" />
      <Rainbow className="absolute left-[14%] top-[10%] w-[72%]" />
      <Cloud className="anim-drift absolute left-0 top-[22%] w-[30%] text-white" />
      <Cloud className="anim-drift absolute right-0 top-[8%] w-[24%] text-white/90 [animation-delay:-5s]" />
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="Viața în grădiniță" className="absolute inset-[18%] h-[64%] w-[64%] rounded-[45%_55%_50%_50%] border-8 border-white object-cover shadow-lift" />
      ) : (
        <>
          <svg viewBox="0 0 400 140" className="absolute bottom-[8%] left-[6%] w-[88%]">
            <path d="M0 140 Q90 30 210 90 T400 70 V140z" fill="#a8dfc4" />
            <path d="M0 140 Q130 80 250 112 T400 105 V140z" fill="#8fd3b4" />
          </svg>
          <Mascot kind="Bear" className="anim-bob absolute bottom-[14%] left-[30%] w-[40%] [animation-delay:-1s]" />
        </>
      )}
      <Mascot kind="Bee" className="anim-bob absolute left-[2%] top-[38%] w-[25%]" />
      <Mascot kind="Butterfly" className="anim-bob absolute right-[1%] top-[28%] w-[28%] [animation-delay:-2s]" />
      <Mascot kind="Bunny" className="anim-bob absolute bottom-[4%] left-[6%] w-[26%] [animation-delay:-3s]" />
      <Mascot kind="Ladybug" className="anim-bob absolute bottom-[3%] right-[7%] w-[25%] [animation-delay:-4s]" />
      <Star className="anim-twinkle absolute left-[18%] top-[6%] w-8 text-amber-300" />
      <Star className="anim-twinkle absolute right-[10%] top-[56%] w-6 text-white [animation-delay:-1.5s]" />
      <Flower className="absolute bottom-0 left-[47%] w-10 text-white" />
    </div>
  );
}
