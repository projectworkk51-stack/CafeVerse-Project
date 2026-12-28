import { Suspense } from "react";
import { logout } from "@/app/auth/actions";
import ProfileForm from "@/components/ProfileForm";
import { requireProfile } from "@/lib/auth";

async function Profile() {
  const p = await requireProfile();
  return (
    <>
      <p className="mt-2 text-roast">{p.email} · {p.role}</p>
      <ProfileForm name={p.full_name ?? ""} phone={p.phone ?? ""} />
      <form action={logout}><button className="mt-8 underline">Log out</button></form>
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="font-display text-4xl">Your profile</h1>
      <Suspense fallback={<p className="mt-4">Loading…</p>}><Profile /></Suspense>
    </main>
  );
}
