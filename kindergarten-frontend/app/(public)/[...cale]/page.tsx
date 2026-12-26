import { notFound } from "next/navigation";

/** Unknown addresses land here, so the "not found" page keeps the menu and the footer. */
export default function Unknown() {
  notFound();
}
