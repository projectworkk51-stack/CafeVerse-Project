import { Suspense } from "react";
import { requireProfile } from "@/lib/auth";

async function Content() {
  await requireProfile(["admin"]);
  return <h1 className="font-display text-4xl">Admin dashboard (built in Phase 10)</h1>;
}

export default function Page() {
  return (
    <main className="px-6 py-16">
      <Suspense fallback={<p>Loading…</p>}><Content /></Suspense>
    </main>
  );
}
