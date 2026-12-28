"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/auth/actions";

const input = "mt-1 w-full rounded-lg border border-beige bg-white px-3 py-2";

export default function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, { message: "" });
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block">Full name<input name="full_name" defaultValue={name} required className={input} /></label>
      <label className="block">Phone<input name="phone" defaultValue={phone} className={input} /></label>
      <p role="status">{state.message}</p>
      <button disabled={pending} className="rounded-lg bg-espresso px-5 py-2 text-cream disabled:opacity-60">Save</button>
    </form>
  );
}
