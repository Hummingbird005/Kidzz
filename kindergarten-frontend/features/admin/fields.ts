import { z } from "@/lib/zod";
import type { Row } from "./types";

export type FieldType = "text" | "textarea" | "richtext" | "number" | "date" | "datetime" | "time" | "select" | "multiselect" | "checkbox" | "image" | "file";
export interface Field {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  hint?: string;
  options?: [string | number, string][];
  /** select only: the value is a number, and "" means none */
  numeric?: boolean;
  default?: unknown;
  /** shown under "Setări avansate" */
  advanced?: boolean;
}

export const statusFields: Field[] = [
  { name: "status", label: "Stare", type: "select", options: [["Draft", "Ciornă"], ["Published", "Publicat"], ["Archived", "Arhivat"]], default: "Draft" },
  { name: "publishedAt", label: "Data publicării (opțional)", type: "datetime", hint: "O dată viitoare programează publicarea anunțurilor." },
];

const pad = (n: number) => String(n).padStart(2, "0");
const toLocal = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** API row → form values (inputs work with strings). */
export function toForm(fields: Field[], row: Partial<Row>) {
  return Object.fromEntries(fields.map((f) => {
    const v = row[f.name] ?? f.default;
    switch (f.type) {
      case "multiselect": return [f.name, ((v as unknown[]) ?? []).map(String)];
      case "checkbox": return [f.name, !!v];
      case "image": case "file": return [f.name, (v as number) ?? null];
      case "datetime": return [f.name, v ? toLocal(v as string) : ""];
      case "time": return [f.name, v ? String(v).slice(0, 5) : ""];
      default: return [f.name, v === undefined || v === null ? "" : String(v)];
    }
  }));
}

/** Form values → API body. */
export function toBody(fields: Field[], values: Record<string, unknown>) {
  return Object.fromEntries(fields.map((f) => {
    const v = values[f.name];
    switch (f.type) {
      case "number": return [f.name, Number(v || 0)];
      case "multiselect": return [f.name, (v as string[]).map(Number)];
      case "date": return [f.name, v || null];
      case "datetime": return [f.name, v ? new Date(v as string).toISOString() : null];
      case "time": return [f.name, v ? `${v}:00` : null];
      case "select": return [f.name, f.numeric ? (v === "" ? null : Number(v)) : v];
      default: return [f.name, v];
    }
  }));
}

export function toSchema(fields: Field[]) {
  return z.object(Object.fromEntries(fields.map((f) => {
    const required = "Câmp obligatoriu.";
    let schema: z.ZodType;
    if (f.type === "checkbox") schema = z.boolean();
    else if (f.type === "multiselect") schema = z.array(z.string());
    else if (f.type === "image" || f.type === "file") schema = f.required ? z.number({ error: required }) : z.number().nullable();
    else {
      let text = z.string();
      if (f.required) text = text.trim().min(1, required);
      if (f.max && f.type !== "number") text = text.max(f.max, `Maxim ${f.max} caractere.`);
      schema = f.type === "number"
        ? text.refine((v) => v === "" || ((f.min === undefined || Number(v) >= f.min) && (f.max === undefined || Number(v) <= f.max)), `Valoare între ${f.min ?? 0} și ${f.max ?? "…"}.`)
        : text;
    }
    return [f.name, schema];
  })));
}
