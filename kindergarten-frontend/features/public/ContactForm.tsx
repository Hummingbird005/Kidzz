"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "@/lib/zod";
import { ApiError, request } from "@/services/browser";

const schema = z.object({
  name: z.string().trim().min(1, "Introduceți numele.").max(100),
  email: z.email("Introduceți o adresă de email validă."),
  phone: z.string().max(30).optional(),
  message: z.string().trim().min(10, "Mesajul trebuie să aibă cel puțin 10 caractere.").max(2000),
  consent: z.boolean().refine(Boolean, "Este necesar acordul pentru prelucrarea datelor."),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function ContactForm() {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting, isSubmitSuccessful } } =
    useForm<Values>({ resolver: zodResolver(schema), defaultValues: { consent: false } });

  const submit = handleSubmit(async (values) => {
    try {
      await request("POST", "contact", values);
    } catch (e) {
      setError("root", { message: e instanceof ApiError ? e.message : "Nu am putut trimite mesajul. Încercați din nou." });
    }
  });

  if (isSubmitSuccessful && !errors.root)
    return (
      <div role="status" className="card p-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden />
        <h2 className="mt-3 text-2xl">Mesajul a fost trimis</h2>
        <p className="mt-2 text-muted">Vă mulțumim! Vă răspundem cât de curând.</p>
      </div>
    );

  const field = (name: "name" | "email" | "phone", label: string, type: string, autoComplete: string) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} type={type} autoComplete={autoComplete} className="input" aria-invalid={!!errors[name]} aria-describedby={`${name}-error`} {...register(name)} />
      <p id={`${name}-error`} className="field-error">{errors[name]?.message}</p>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="card space-y-3 p-6 sm:p-8">
      {field("name", "Nume", "text", "name")}
      {field("email", "Email", "email", "email")}
      {field("phone", "Telefon (opțional)", "tel", "tel")}
      <div>
        <label className="label" htmlFor="message">Mesaj</label>
        <textarea id="message" rows={5} className="input" aria-invalid={!!errors.message} aria-describedby="message-error" {...register("message")} />
        <p id="message-error" className="field-error">{errors.message?.message}</p>
      </div>
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" {...register("website")} />
      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-5 accent-violet" {...register("consent")} />
          <span>Sunt de acord cu prelucrarea datelor pentru a primi un răspuns, conform <Link href="/politica-de-confidentialitate" className="font-bold text-violet underline">politicii de confidențialitate</Link>.</span>
        </label>
        <p className="field-error">{errors.consent?.message}</p>
      </div>
      {errors.root && <p role="alert" className="field-error">{errors.root.message}</p>}
      <button type="submit" className="btn-primary" disabled={isSubmitting}><Send className="size-4" aria-hidden />{isSubmitting ? "Se trimite…" : "Trimite mesajul"}</button>
    </form>
  );
}
