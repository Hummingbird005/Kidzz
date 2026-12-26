import type { Image } from "@/types";

// The longest side of each stored size, as in the API's MediaService.
const sizes = { thumb: 480, medium: 1200, full: 2200 };

/** Lets the browser pick the stored size that fits the space and the screen's density. */
export function srcSet({ thumbUrl, width, height }: Image) {
  if (!width || !height) return undefined;
  const scale = (side: number) => Math.round(width * Math.min(1, side / Math.max(width, height)));
  const base = thumbUrl.split("?")[0];
  return Object.entries(sizes).map(([name, side]) => `${base}?size=${name} ${scale(side)}w`).join(", ");
}
