"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";

type Item = { id: string; name: string; price: number; available: boolean };
type Props = { slug: string; items: Item[]; bookings: { id: string; label: string }[] };

export default function OrderPanel({ slug, items, bookings }: Props) {
  const cart = useCart(slug);
  const [booking, setBooking] = useState(bookings[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const chosen = items.filter((i) => cart.items[i.id]);
  const total = chosen.reduce((sum, i) => sum + i.price * cart.items[i.id], 0);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch(`/api/reservations/${booking}/order`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: chosen.map((i) => ({ id: i.id, quantity: cart.items[i.id] })) }),
      });
      const data = await res.json();
      setMessage(res.ok ? `Saved. Pay ₹${data.total} at the cafe.` : data.error);
    } catch {
      setMessage("Could not reach the server.");
    }
    setBusy(false);
  }

  return (
    <>
      {items.map((i) => (
        <div key={i.id} className="flex justify-between border-b border-beige py-2">
          <span>{i.name}, ₹{i.price}{!i.available && " (unavailable)"}</span>
          <span className="flex gap-3">
            <button aria-label={`Remove one ${i.name}`} onClick={() => cart.change(i.id, -1)}>−</button>
            {cart.items[i.id] ?? 0}
            <button aria-label={`Add one ${i.name}`} disabled={!i.available} onClick={() => cart.change(i.id, 1)}>+</button>
          </span>
        </div>
      ))}
      <p className="mt-4 text-xl">Total: ₹{total}</p>
      {bookings.length ? (<>
        <select aria-label="Booking" value={booking} onChange={(e) => setBooking(e.target.value)} className="mt-3 w-full rounded-lg border border-beige bg-white p-2">
          {bookings.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        <button onClick={save} disabled={busy} className="mt-3 w-full rounded-lg bg-espresso py-3 text-cream">Save pre-order</button>
        <p className="mt-2 text-sm">Saving replaces any earlier pre-order for that booking. An empty cart removes it.</p>
      </>) : <Link href={`/cafes/${slug}/book`} className="mt-3 block underline">Book a table first. Your cart will be kept.</Link>}
      <p role="status">{message}</p>
    </>
  );
}
