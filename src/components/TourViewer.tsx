"use client";
import "pannellum/build/pannellum.css";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useEffect, useRef, useState } from "react";

export type Scene = { id: string; name: string; path: string; is_sample: boolean; is_entrance: boolean; start_yaw: number };
export type Hotspot = { id: string; panorama_id: string; type: string; label: string; yaw: number; pitch: number;
  target_panorama_id: string | null; table_id: string | null };
export type Table = { id: string; code: string; seats: number };
export type Category = { id: string; name: string; menu_items: { id: string; name: string; description: string | null;
  ingredients: string | null; price: number; available: boolean }[] };

type Viewer = { destroy(): void; loadScene(id: string): void; on(event: "scenechange", fn: (id: string) => void): void };
type Panel = { type: "menu" } | { type: "table"; table: Table } | { type: "info"; text: string } | null;
type Props = { slug: string; scenes: Scene[]; hotspots: Hotspot[]; tables: Table[]; menu: Category[] };

export default function TourViewer({ slug, scenes, hotspots, tables, menu }: Props) {
  const cart = useCart(slug);
  const box = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const first = (scenes.find((s) => s.is_entrance) ?? scenes[0]).id;
  const [current, setCurrent] = useState(first);
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      await import("pannellum/build/pannellum.js");
      if (cancelled || !box.current) return;
      const lib = (window as unknown as { pannellum: { viewer(el: HTMLElement, config: object): Viewer } }).pannellum;
      const config = Object.fromEntries(scenes.map((s) => [s.id, {
        type: "equirectangular", panorama: s.path, yaw: s.start_yaw, hfov: 100,
        hotSpots: hotspots.filter((h) => h.panorama_id === s.id).map((h) => {
          const spot = { pitch: h.pitch, yaw: h.yaw, text: h.label };
          if (h.type === "scene") return { ...spot, type: "scene", sceneId: h.target_panorama_id };
          return { ...spot, type: "info", clickHandlerFunc: () => {
            const table = tables.find((t) => t.id === h.table_id);
            if (h.type === "menu") setPanel({ type: "menu" });
            else if (table) setPanel({ type: "table", table });
            else setPanel({ type: "info", text: h.label });
          } };
        }),
      }]));
      viewer.current = lib.viewer(box.current, {
        default: { firstScene: first, sceneFadeDuration: 800, autoLoad: true }, scenes: config,
      });
      viewer.current.on("scenechange", (id) => { setCurrent(id); setPanel(null); });
    }
    start();
    return () => { cancelled = true; viewer.current?.destroy(); viewer.current = null; };
  }, [scenes, hotspots, tables, first]);

  const scene = scenes.find((s) => s.id === current);
  return (
    <main className="flex h-dvh flex-col bg-espresso text-cream">
      <header className="flex justify-between px-4 py-2">
        <Link href={`/cafes/${slug}`} className="underline">Leave tour</Link>
        <p>{scene?.name}{scene?.is_sample && " (sample panorama)"}</p>
      </header>
      <div className="relative min-h-0 flex-1">
        <div ref={box} className="h-full w-full" />
        {panel && (
          <aside className="absolute inset-y-0 right-0 z-10 w-full max-w-sm overflow-y-auto bg-cream p-5 text-espresso">
            <button onClick={() => setPanel(null)} className="float-right underline">Close</button>
            {panel.type === "info" && <p>{panel.text}</p>}
            {panel.type === "table" && (<>
              <h2 className="font-display text-3xl">Table {panel.table.code}</h2>
              <p>Seats {panel.table.seats}</p>
              <Link href={`/cafes/${slug}/book?table=${panel.table.id}`} className="mt-4 inline-block underline">Book this table</Link>
            </>)}
            {panel.type === "menu" && <Link href={`/cafes/${slug}/order`} className="underline">View cart</Link>}
            {panel.type === "menu" && menu.map((c) => (
              <section key={c.id} className="mt-6">
                <h2 className="font-display text-2xl">{c.name}</h2>
                {c.menu_items.map((i) => (
                  <div key={i.id} className="mt-2 border-b border-beige pb-2">
                    <p>{i.name}, ₹{i.price}{!i.available && " (unavailable)"}</p>
                    <p className="text-sm text-roast">{i.description}. Ingredients: {i.ingredients}</p>
                    {i.available && <button onClick={() => cart.change(i.id, 1)} className="underline">Add to cart ({cart.items[i.id] ?? 0})</button>}
                  </div>
                ))}
              </section>
            ))}
          </aside>
        )}
      </div>
      <nav aria-label="Areas" className="flex gap-2 overflow-x-auto p-2">
        {scenes.map((s) => (
          <button key={s.id} onClick={() => viewer.current?.loadScene(s.id)} aria-current={s.id === current}
            className="shrink-0 rounded-full border border-beige px-3 py-1 aria-[current=true]:bg-cream aria-[current=true]:text-espresso">
            {s.name}
          </button>
        ))}
      </nav>
    </main>
  );
}
