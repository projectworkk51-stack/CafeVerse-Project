"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/auth/actions";

const input = "mt-1 w-full rounded-lg border border-beige bg-white px-3 py-2";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isNew = mode === "register";
  const [state, action, pending] = useActionState(isNew ? register : login, { message: "" });

  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <Link href="/" className="font-display text-xl">CafeVerse</Link>
      <h1 className="mt-8 font-display text-4xl">{isNew ? "Create your account" : "Welcome back"}</h1>
      <form action={action} className="mt-8 space-y-4">
        {isNew && <label className="block">Full name<input name="full_name" required autoComplete="name" className={input} /></label>}
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
        <label className="block">Password<input name="password" type="password" required minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} className={input} /></label>
        <p role="status" className="text-red-800">{state.message}</p>
        <button disabled={pending} className="w-full rounded-lg bg-espresso py-3 text-cream disabled:opacity-60">
          {pending ? "Please wait…" : isNew ? "Register" : "Log in"}
        </button>
      </form>
      <Link href={isNew ? "/login" : "/register"} className="mt-6 block text-roast underline">
        {isNew ? "I already have an account" : "Create an account"}
      </Link>
    </main>
  );
}
