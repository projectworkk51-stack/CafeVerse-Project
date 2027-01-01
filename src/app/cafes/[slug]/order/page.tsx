import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import OrderPanel from "@/components/OrderPanel";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function Order({ params }: { params: Promise<{ slug: string }> }) {
  await requireProfile();
  const { slug } = await params;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  const { data: cafe } = await db.from("cafes").select("id, timezone").eq("slug", slug).maybeSingle();
  if (!cafe) notFound();
  const [menu, bookings] = await Promise.all([
    db.from("menu_items").select("id, name, price, available").eq("cafe_id", cafe.id).order("name"),
    db.from("reservations").select("id, during").eq("cafe_id", cafe.id).eq("user_id", user!.id)
      .eq("status", "confirmed").order("during"),
  ]);
  const error = menu.error ?? bookings.error;
  if (error) throw new Error(`Could not load the menu: ${error.message}`);

  const upcoming = (bookings.data ?? []).flatMap((b) => {
    const start = new Date(String(b.during).split(",")[0].replace(/[\["(]/g, "").replace(" ", "T").replace(/\+00$/, "Z"));
    return start.getTime() > Date.now()
      ? [{ id: b.id, label: start.toLocaleString("en-IN", { timeZone: cafe.timezone, dateStyle: "medium", timeStyle: "short" }) }] : [];
  });
  return <OrderPanel slug={slug} items={menu.data ?? []} bookings={upcoming} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-8">
      <Link href="/map" className="underline">Back to map</Link>
      <h1 className="my-4 font-display text-4xl">Menu and pre-order</h1>
      <Suspense fallback={<p>Loading…</p>}><Order params={params} /></Suspense>
    </main>
  );
}
