import type { ReactNode } from "react";
import { AdminProviders } from "@/features/admin/shell";

export const metadata = { title: "Administrare", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminProviders>{children}</AdminProviders>;
}
