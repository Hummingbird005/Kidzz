import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { Settings } from "@/types";

const base = process.env.API_INTERNAL_URL ?? "http://localhost:5080";
export const siteUrl = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Server-side read of the public API. Never cached, so unpublishing and consent changes show at once. */
export async function api<T>(path: string): Promise<T> {
  const response = await fetch(`${base}/api/v1/${path}`, { cache: "no-store" });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`API ${response.status} for ${path}`);
  return (response.status === 204 ? null : await response.json()) as T;
}

export const getSettings = cache(() => api<Settings>("site-settings"));
