import { Suspense } from "react";
import { requireProfile } from "@/lib/auth";

async function Content() {
  await requireProfile(["owner", "admin"]);
  return <h1 className="font-display text-4xl">Owner dashboard (built in Phase 9)</h1>;
}

export default function Page() {
  return (
    <main className="px-6 py-16">
      <Suspense fallback={<p>Loading…</p>}><Content /></Suspense>
    </main>
  );
}
