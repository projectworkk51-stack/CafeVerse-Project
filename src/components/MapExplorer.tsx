"use client";
import Link from "next/link";
import { useState } from "react";
import { AdvancedMarker, APIProvider, Map } from "@vis.gl/react-google-maps";
import CafePhoto from "@/components/CafePhoto";
import type { Cafe } from "@/lib/cafes";

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";
const field = "rounded-lg border border-beige bg-white px-3 py-2";

export default function MapExplorer({ cafes }: { cafes: Cafe[] }) {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const shown = cafes.filter((c) => (!city || c.city === city) &&
    `${c.name} ${c.address}`.toLowerCase().includes(search.toLowerCase()));
  const cafe = shown.find((c) => c.slug === selected);
  const centre = cafes[0] ? { lat: cafes[0].lat, lng: cafes[0].lng } : { lat: 17.4156, lng: 78.4347 };

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[2fr_1fr]">
      <div className="h-[65vh] overflow-hidden rounded-xl bg-beige">
        {apiKey && !failed ? (
          <APIProvider apiKey={apiKey} onError={() => setFailed(true)}>
            <Map mapId={mapId} defaultCenter={centre} defaultZoom={13} gestureHandling="greedy">
              {shown.map((c) => (
                <AdvancedMarker key={c.slug} title={c.name} position={{ lat: c.lat, lng: c.lng }}
                  onClick={() => setSelected(c.slug)} />
              ))}
            </Map>
          </APIProvider>
        ) : (
          <p className="p-6">The map is unavailable. Check the Google Maps key. You can still pick a cafe from the list.</p>
        )}
      </div>
      <aside className="space-y-3">
        <input aria-label="Search cafes" placeholder="Search name or area" value={search}
          onChange={(e) => setSearch(e.target.value)} className={`${field} w-full`} />
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className={`${field} w-full`}>
          <option value="">All cities</option>
          {[...new Set(cafes.map((c) => c.city))].map((name) => <option key={name}>{name}</option>)}
        </select>
        {shown.length === 0 && <p>No cafes match.</p>}
        {shown.map((c) => (
          <button key={c.slug} onClick={() => setSelected(c.slug)} aria-pressed={c.slug === selected}
            className="block w-full rounded-lg border border-beige p-3 text-left aria-pressed:border-roast">
            {c.name}, {c.city}
          </button>
        ))}
        {cafe && (
          <section className="rounded-xl bg-white p-4">
            <CafePhoto src={cafe.photo} name={cafe.name} />
            <h2 className="mt-3 font-display text-2xl">{cafe.name}</h2>
            <p>{cafe.address}</p>
            <p>Today: {cafe.hoursToday}</p>
            <p>{cafe.rating}</p>
            <Link href={`/cafes/${cafe.slug}`} className="mt-3 inline-block rounded-lg bg-espresso px-4 py-2 text-cream">
              Explore cafe
            </Link>
          </section>
        )}
      </aside>
    </div>
  );
}
