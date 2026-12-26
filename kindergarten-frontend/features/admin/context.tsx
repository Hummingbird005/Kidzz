"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { ApiError, request } from "@/services/browser";
import type { Lookups, Me } from "./types";

export const MeContext = createContext<Me | null>(null);
export function useMe() {
  const me = useContext(MeContext);
  if (!me) throw new Error("No session");
  return me;
}
export const useCan = () => {
  const me = useMe();
  return (permission: string) => me.permissions.includes(permission);
};

export const useLookups = () => useQuery({ queryKey: ["lookups"], queryFn: () => request<Lookups>("GET", "admin/lookups") });

type Toast = { id: number; text: string; error: boolean };
const ToastContext = createContext<(text: string, error?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, error = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, error }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), error ? 7000 : 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      {/* A popover is drawn in the top layer, so messages stay visible above open dialogs. */}
      <div popover="manual" ref={(el) => { if (!el) return; if (el.matches(":popover-open")) el.hidePopover(); if (toasts.length) el.showPopover(); }}
        className="fixed inset-auto bottom-4 right-4 m-0 w-80 max-w-[90vw] space-y-2 bg-transparent p-0" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} role={t.error ? "alert" : "status"} className={`anim-rise rounded-2xl px-4 py-3 font-bold shadow-lift ${t.error ? "bg-rose-100 text-rose-900" : "bg-mint text-ink"}`}>{t.text}</p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Runs a write, reports the outcome and refreshes every cached list. */
export function useAction() {
  const client = useQueryClient();
  const toast = useToast();
  return useCallback(async (work: () => Promise<unknown>, success?: string) => {
    try {
      await work();
      if (success) toast(success);
      return true;
    } catch (e) {
      const details = e instanceof ApiError ? Object.values(e.fields).flat().join(" ") : "";
      toast(details || (e instanceof Error ? e.message : "A apărut o eroare."), true);
      return false;
    } finally {
      await client.invalidateQueries();
    }
  }, [client, toast]);
}
