"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "@/lib/zod";
import { HeroScene } from "@/components/illustrations/HeroScene";
import { Mascot } from "@/components/illustrations/Mascot";
import { ApiError, request } from "@/services/browser";

const schema = z.object({ email: z.email("Introduceți emailul."), password: z.string().min(1, "Introduceți parola."), rememberMe: z.boolean() });

export function LoginForm() {
  const router = useRouter();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { rememberMe: false } });
  const submit = handleSubmit(async (values) => {
    try {
      await request("POST", "auth/login", values);
      router.replace("/admin");
    } catch (e) {
      setError("root", { message: e instanceof ApiError ? e.message : "Serverul nu răspunde." });
    }
  });
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <form onSubmit={submit} noValidate method="post" className="mx-auto w-full max-w-sm space-y-4">
          <div className="mb-8"><Mascot kind="Bee" className="mb-4 size-14 lg:hidden" /><h1 className="text-4xl">Zona personalului</h1><p className="mt-2 text-lg text-muted">Intrați în cont pentru a administra site-ul.</p></div>
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="input" aria-invalid={!!errors.email} aria-describedby="email-error" {...register("email")} /><p id="email-error" className="field-error">{errors.email?.message}</p></div>
          <div><label className="label" htmlFor="password">Parolă</label><input id="password" type="password" autoComplete="current-password" className="input" aria-invalid={!!errors.password} aria-describedby="password-error" {...register("password")} /><p id="password-error" className="field-error">{errors.password?.message}</p></div>
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-brand" {...register("rememberMe")} />Ține-mă minte pe acest dispozitiv</label>
          {errors.root && <p role="alert" className="field-error">{errors.root.message}</p>}
          <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? "Se verifică…" : "Intră în cont"}</button>
          <p className="pt-4"><Link href="/" className="font-medium text-brand hover:underline">Înapoi la site</Link></p>
        </form>
      </div>
      <div aria-hidden className="hidden flex-col justify-end overflow-hidden bg-butter lg:flex">
        <div className="mx-auto w-full max-w-3xl px-10"><HeroScene /></div>
        <div className="h-24 bg-[#f3bf3c]" />
      </div>
    </main>
  );
}
