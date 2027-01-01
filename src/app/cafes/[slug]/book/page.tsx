import Link from "next/link";
import { Suspense } from "react";
import BookingPanel from "@/components/BookingPanel";
import { requireProfile } from "@/lib/auth";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ table?: string; change?: string }> };

async function Booking({ params, searchParams }: Props) {
  await requireProfile();
  const { slug } = await params;
  const { table, change } = await searchParams;
  const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return (<>
    <Link href={`/cafes/${slug}`} className="underline">Back to cafe</Link>
    <h1 className="mt-4 font-display text-4xl">{change ? "Change your booking" : "Choose your table"}</h1>
    <BookingPanel key={`${slug}-${change}`} slug={slug} defaultDate={tomorrow} initialTable={table} changeId={change} />
  </>);
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <Suspense fallback={<p>Loading…</p>}><Booking {...props} /></Suspense>
    </main>
  );
}
