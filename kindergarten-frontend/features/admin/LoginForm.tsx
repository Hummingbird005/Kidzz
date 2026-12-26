"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "@/lib/zod";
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
    <main className="grid min-h-dvh place-items-center bg-gradient-to-br from-butter-soft via-pink-soft to-sky-soft p-5">
      <form onSubmit={submit} noValidate method="post" className="card anim-rise w-full max-w-sm space-y-4 p-7">
        <div className="text-center"><Mascot kind="Bear" className="mx-auto w-24" /><h1 className="text-2xl">Zona personalului</h1></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="input" {...register("email")} /><p className="field-error">{errors.email?.message}</p></div>
        <div><label className="label" htmlFor="password">Parolă</label><input id="password" type="password" autoComplete="current-password" className="input" {...register("password")} /><p className="field-error">{errors.password?.message}</p></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-violet" {...register("rememberMe")} />Ține-mă minte pe acest dispozitiv</label>
        {errors.root && <p role="alert" className="field-error">{errors.root.message}</p>}
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? "Se verifică…" : "Intră în cont"}</button>
      </form>
    </main>
  );
}
