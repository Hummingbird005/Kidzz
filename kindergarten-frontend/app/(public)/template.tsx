import type { ReactNode } from "react";

/** Re-mounted on every navigation, which gives a light page transition without delaying content. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="anim-rise [animation-duration:0.45s]">{children}</div>;
}
