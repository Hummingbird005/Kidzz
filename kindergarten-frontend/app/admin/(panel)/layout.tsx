import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/shell";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
