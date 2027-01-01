import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CafePhoto from "@/components/CafePhoto";
import { getCafes } from "@/lib/cafes";

async function Landing({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [cafe] = await getCafes(slug);
  if (!cafe) notFound();
  return (
    <>
      <CafePhoto src={cafe.photo} name={cafe.name} />
      <h1 className="mt-6 font-display text-5xl">{cafe.name}</h1>
      <p className="mt-3 text-lg">{cafe.description}</p>
      <p className="mt-4">{cafe.address}, {cafe.city}</p>
      <p>Open today: {cafe.hoursToday}</p>
      <p>Rating: {cafe.rating}</p>
      <p>Accessibility: {cafe.accessibility ?? "Not listed"}</p>
      <Link href={`/cafes/${cafe.slug}/tour`}
        className="mt-8 block rounded-full bg-espresso py-4 text-center text-lg tracking-widest text-cream">
        ENTER CAFE
      </Link>
      <Link href={`/cafes/${cafe.slug}/book`} className="mt-4 block text-center underline">Book a table</Link>
      <Link href={`/cafes/${cafe.slug}/order`} className="mt-2 block text-center underline">Menu and pre-order</Link>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <Link href="/map" className="mb-6 inline-block underline">Back to map</Link>
      <Suspense fallback={<p>Loading…</p>}><Landing params={params} /></Suspense>
    </main>
  );
}
