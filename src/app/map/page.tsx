import Link from "next/link";
import { Suspense } from "react";
import MapExplorer from "@/components/MapExplorer";
import { getCafes } from "@/lib/cafes";

async function Cafes() {
  return <MapExplorer cafes={await getCafes()} />;
}

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <Link href="/profile" className="float-right underline">Profile</Link>
      <h1 className="font-display text-4xl">Find your cafe</h1>
      <Suspense fallback={<p className="mt-6">Loading cafes…</p>}><Cafes /></Suspense>
    </main>
  );
}
