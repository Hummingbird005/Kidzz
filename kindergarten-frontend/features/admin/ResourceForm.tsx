"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useEffect, type RefObject } from "react";
import { Controller, useForm } from "react-hook-form";
import { ApiError, request } from "@/services/browser";
import { useToast } from "./context";
import { toBody, toForm, toSchema, type Field } from "./fields";
import { MediaField } from "./media";
import { RichText } from "./RichText";
import type { Row } from "./types";
import { FormActions } from "./ui";

export function ResourceForm({ endpoint, fields, row, extra, dirty, onCancel, onDone }:
  { endpoint: string; fields: Field[]; row: Partial<Row>; extra?: Record<string, unknown>; dirty: RefObject<boolean>; onCancel: () => void; onDone: () => void }) {
  const toast = useToast();
  const client = useQueryClient();
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, isDirty } } = useForm<Record<string, unknown>>({
    resolver: zodResolver(toSchema(fields)), defaultValues: toForm(fields, row),
  });

  useEffect(() => { dirty.current = isDirty; }, [dirty, isDirty]);
  useEffect(() => () => { dirty.current = false; }, [dirty]);

  const submit = handleSubmit(async (values) => {
    try {
      const body = { ...toBody(fields, values), ...extra };
      await request(row.id ? "PUT" : "POST", row.id ? `admin/${endpoint}/${row.id}` : `admin/${endpoint}`, body);
      toast("Modificările au fost salvate.");
      await client.invalidateQueries();
      onDone();
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
      const known = Object.entries(e.fields).filter(([k]) => fields.some((f) => f.name === k));
      for (const [name, messages] of known) setError(name, { message: messages.join(" ") });
      setError("root", { message: known.length ? e.message : Object.values(e.fields).flat().join(" ") || e.message });
    }
  });

  const render = (list: Field[]) => list.map((f) => {
        const id = `f-${f.name}`;
        const wide = f === fields[0] || ["textarea", "richtext", "multiselect", "image", "file"].includes(f.type ?? "");
        const common = { id, className: "input", "aria-invalid": !!errors[f.name], "aria-describedby": `${id}-note` };
        return (
          <div key={f.name} className={wide ? "sm:col-span-2" : undefined}>
            {f.type === "checkbox" ? (
              <label className="mt-7 flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5 accent-brand" {...register(f.name)} />{f.label}</label>
            ) : f.type === "multiselect" ? (
              <fieldset>
                <legend className="label">{f.label}</legend>
                <div className="flex max-h-36 flex-wrap gap-x-5 gap-y-2 overflow-y-auto rounded-lg border border-ink/25 bg-white p-3">
                  {f.options?.length ? f.options.map(([value, label]) => (
                    <label key={value} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" value={String(value)} {...register(f.name)} />{label}</label>
                  )) : <span className="text-sm text-muted">Nu există opțiuni.</span>}
                </div>
              </fieldset>
            ) : (
              <>
                {f.type === "image" || f.type === "file" || f.type === "richtext" ? <span className="label">{f.label}</span> : <label className="label" htmlFor={id}>{f.label}{f.required && <span className="text-rose-700"> *</span>}</label>}
                {f.type === "textarea" ? <textarea rows={4} {...common} {...register(f.name)} />
                  : f.type === "richtext" ? <Controller control={control} name={f.name} render={({ field }) => <RichText label={f.label} value={field.value as string} onChange={field.onChange} />} />
                  : f.type === "image" || f.type === "file" ? <Controller control={control} name={f.name} render={({ field }) => <MediaField kind={f.type === "image" ? "Image" : "Document"} value={field.value as number | null} onChange={field.onChange} />} />
                  : f.type === "select" ? (
                    <select {...common} {...register(f.name)}>
                      {(f.numeric || f.required) && <option value="">{f.required ? "Alegeți…" : "— Niciunul —"}</option>}
                      {f.options?.map(([value, label]) => <option key={value} value={String(value)}>{label}</option>)}
                    </select>
                  ) : <input type={f.type === "datetime" ? "datetime-local" : f.type ?? "text"} {...common} {...register(f.name)} />}
              </>
            )}
            <p id={`${id}-note`} className={errors[f.name] ? "field-error" : "mt-1 text-[13px] text-muted"}>{(errors[f.name]?.message as string) ?? f.hint}</p>
          </div>
        );
  });
  const advanced = fields.filter((f) => f.advanced);

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col gap-6">
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">{render(fields.filter((f) => !f.advanced))}</div>
      {advanced.length > 0 && (
        <details className="group rounded-lg border border-ink/12" open={advanced.some((f) => errors[f.name]) || undefined}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold">
            <span>Setări avansate <span className="font-normal text-muted">({advanced.map((f) => f.label.toLowerCase()).join(", ")})</span></span>
            <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="grid gap-x-5 gap-y-4 border-t border-ink/12 p-4 sm:grid-cols-2">{render(advanced)}</div>
        </details>
      )}
      {errors.root && <p role="alert" className="field-error">{errors.root.message}</p>}
      <FormActions onCancel={onCancel} busy={isSubmitting} />
    </form>
  );
}
