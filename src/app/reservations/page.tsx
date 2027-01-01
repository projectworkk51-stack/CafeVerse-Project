import Link from "next/link";
import QRCode from "qrcode";
import { Suspense } from "react";
import CancelButton from "@/components/CancelButton";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function History() {
  await requireProfile();
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  const { data, error } = await db.from("reservations")
    .select("id, qr_token, during, guests, status, occasion, cafes(name, slug, timezone), cafe_tables(code), orders(total, order_items(quantity, menu_items(name)))")
    .eq("user_id", user!.id).order("during", { ascending: false });
  if (error) throw new Error(`Could not load reservations: ${error.message}`);
  if (!data.length) return <p className="mt-6">No reservations yet. <Link href="/map" className="underline">Find a cafe</Link></p>;

  return Promise.all(data.map(async (r) => {
    const cafe = r.cafes as unknown as { name: string; slug: string; timezone: string };
    const table = r.cafe_tables as unknown as { code: string };
    const start = new Date(String(r.during).split(",")[0].replace(/[\["(]/g, "").replace(" ", "T").replace(/\+00$/, "Z"));
    const order = r.orders as unknown as { total: number; order_items: { quantity: number; menu_items: { name: string } }[] } | null;
    const open = r.status === "confirmed" && start.getTime() > Date.now();
    const qr = open ? await QRCode.toDataURL(`cafeverse:${r.qr_token}`, { width: 180 }) : null;
    return (
      <article key={r.id} className="mt-4 rounded-xl bg-white p-4">
        <h2 className="font-display text-2xl">{cafe.name}, table {table.code}</h2>
        <p>{start.toLocaleString("en-IN", { timeZone: cafe.timezone, dateStyle: "medium", timeStyle: "short" })} · {r.guests} guests · {r.status}</p>
        {r.occasion && <p>{r.occasion}</p>}
        {order && <p>Pre-order: {order.order_items.map((i) => `${i.quantity} × ${i.menu_items.name}`).join(", ")} (₹{order.total})</p>}
        {qr && <img src={qr} alt="Booking QR code" width={180} height={180} />}
        {open && <p className="mt-2 flex gap-4">
          <Link href={`/cafes/${cafe.slug}/book?change=${r.id}`} className="underline">Change</Link>
          <Link href={`/cafes/${cafe.slug}/order`} className="underline">Food pre-order</Link>
          <CancelButton id={r.id} />
        </p>}
      </article>
    );
  }));
}

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <Link href="/map" className="underline">Back to map</Link>
      <h1 className="mt-4 font-display text-4xl">My reservations</h1>
      <Suspense fallback={<p>Loading…</p>}><History /></Suspense>
    </main>
  );
}
