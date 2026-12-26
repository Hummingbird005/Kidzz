import "@/styles/globals.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

// Subset to Latin and Latin Extended-A plus the Romanian ș and ț. Licences are next to the files.
const display = localFont({ src: "../assets/fonts/Gabarito.woff2", weight: "400 900", variable: "--font-gabarito", display: "swap" });
const text = localFont({ src: "../assets/fonts/Figtree.woff2", weight: "300 900", variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = { metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000") };
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ro" className={`${display.variable} ${text.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
