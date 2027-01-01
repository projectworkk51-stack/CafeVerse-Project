"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Table = { table_id: string; code: string; seats: number; x: number; y: number; status: string };
type Props = { slug: string; defaultDate: string; initialTable?: string; changeId?: string };

const colours: Record<string, string> = { available: "bg-leaf", reserved: "bg-roast", occupied: "bg-espresso", maintenance: "bg-gray-500" };
const field = "mt-1 block w-full rounded-lg border border-beige bg-white px-3 py-2";

export default function BookingPanel({ slug, defaultDate, initialTable, changeId }: Props) {
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("18:00");
  const [guests, setGuests] = useState(2);
  const [occasion, setOccasion] = useState("");
  const [tables, setTables] = useState<Table[]>([]);
  const [picked, setPicked] = useState(initialTable ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [cafeId, setCafeId] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch(`/api/cafes/${slug}/availability?date=${date}&time=${time}`, { signal });
      const data = await res.json();
      setTables(res.ok ? data.tables : []);
      if (!res.ok) setMessage(data.error);
      else setCafeId(data.cafeId);
    } catch {
      if (!signal?.aborted) setMessage("Could not check availability.");
    }
  }, [slug, date, time]);

  useEffect(() => {
    const control = new AbortController();
    load(control.signal);
    return () => control.abort();
  }, [load]);

  // Reload the plan when anyone books, changes or cancels at this cafe
  useEffect(() => {
    if (!cafeId) return;
    const db = createClient();
    const channel = db.channel(`availability:${cafeId}`)
      .on("broadcast", { event: "changed" }, () => { load(); })
      .subscribe();
    return () => { db.removeChannel(channel); };
  }, [cafeId, load]);

  const table = tables.find((t) => t.table_id === picked);
  const canBook = table?.status === "available" && guests >= 1 && guests <= table.seats;
  const best = tables.filter((t) => t.status === "available" && t.seats >= guests).sort((a, b) => a.seats - b.seats)[0];

  async function book() {
    setBusy(true);
    try {
      const res = await fetch(changeId ? `/api/reservations/${changeId}` : "/api/reservations", {
        method: changeId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: picked, date, time, guests, occasion }),
      });
      const data = await res.json();
      setDone(res.ok);
      setMessage(res.ok ? "Your table is confirmed." : data.error);
      await load();
    } catch {
      setMessage("Could not reach the server. Check My reservations before trying again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[2fr_1fr]">
      <div className="relative h-[60vh] rounded-xl border-4 border-beige">
        {tables.map((t) => (
          <button key={t.table_id} style={{ left: `${t.x}%`, top: `${t.y}%` }}
            onClick={() => { setPicked(t.table_id); setDone(false); setMessage(""); }} aria-pressed={t.table_id === picked}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg px-2 py-2 text-xs text-cream aria-pressed:ring-4 aria-pressed:ring-espresso ${colours[t.status]}`}>
            {t.code} · {t.seats}<br />{t.status}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        <label className="block">Date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setMessage(""); setDone(false); }} className={field} /></label>
        <label className="block">Time<input type="time" value={time} onChange={(e) => { setTime(e.target.value); setMessage(""); setDone(false); }} className={field} /></label>
        <label className="block">Guests<input type="number" min={1} max={12} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className={field} /></label>
        <label className="block">Special occasion (optional)<input value={occasion} maxLength={100} onChange={(e) => setOccasion(e.target.value)} className={field} /></label>
        <p>{best ? `Suggested table: ${best.code}` : "No free table fits this group."}</p>
        <p>{table ? `Table ${table.code}: ${table.seats} seats, ${table.status}` : "Pick a table on the plan."}</p>
        <button onClick={book} disabled={!canBook || busy || done} className="w-full rounded-lg bg-espresso py-3 text-cream disabled:opacity-50">
          {changeId ? "Save changes" : "Reserve table"}
        </button>
        <p role="status">{message}</p>
        <Link href="/reservations" className="underline">My reservations</Link>
      </div>
    </div>
  );
}
