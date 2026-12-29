import { notFound } from "next/navigation";
import { Suspense } from "react";
import TourViewer, { type Category } from "@/components/TourViewer";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function Tour({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireProfile();
  const db = await createClient();
  const { data: cafe } = await db.from("cafes").select("id").eq("slug", slug).eq("status", "approved").maybeSingle();
  if (!cafe) notFound();

  const [scenes, hotspots, tables, menu] = await Promise.all([
    db.from("panoramas").select("id, name, path, is_sample, is_entrance, start_yaw").eq("cafe_id", cafe.id).order("name"),
    db.from("tour_hotspots").select("id, panorama_id, type, label, yaw, pitch, target_panorama_id, table_id").eq("cafe_id", cafe.id),
    db.from("cafe_tables").select("id, code, seats").eq("cafe_id", cafe.id),
    db.from("menu_categories").select("id, name, menu_items(id, name, description, ingredients, price, available)")
      .eq("cafe_id", cafe.id).order("sort_order"),
  ]);
  const error = scenes.error ?? hotspots.error ?? tables.error ?? menu.error;
  if (error) throw new Error(`Could not load the tour: ${error.message}`);
  if (!scenes.data?.length) return <p className="p-8">This cafe has no virtual tour yet.</p>;

  return <TourViewer slug={slug} scenes={scenes.data} hotspots={hotspots.data ?? []}
    tables={tables.data ?? []} menu={(menu.data ?? []) as Category[]} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<p className="p-8">Opening the doors…</p>}><Tour params={params} /></Suspense>;
}
