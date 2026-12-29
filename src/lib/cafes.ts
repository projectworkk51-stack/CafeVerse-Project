import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Cafe = {
  name: string; slug: string; description: string | null; accessibility: string | null; timezone: string;
  address: string; city: string; lat: number; lng: number;
  hoursToday: string; rating: string; photo: string | null;
};

export async function getCafes(slug?: string): Promise<Cafe[]> {
  await requireProfile();
  const supabase = await createClient();
  let query = supabase.from("cafes")
    .select(`name, slug, description, accessibility, timezone,
      cafe_locations(address, city, latitude, longitude),
      opening_hours(weekday, opens, closes), cafe_images(path, kind), reviews(rating)`)
    .eq("status", "approved").order("name");
  if (slug) query = query.eq("slug", slug);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load cafes: ${error.message}`);

  return (data ?? []).flatMap((c) => {
    const loc = Array.isArray(c.cafe_locations) ? c.cafe_locations[0] : c.cafe_locations;
    if (!loc) return []; // a cafe without coordinates cannot be mapped
    const day = new Date(new Date().toLocaleString("en-US", { timeZone: c.timezone })).getDay();
    const hours = c.opening_hours.find((h) => h.weekday === day);
    const total = c.reviews.reduce((sum, r) => sum + r.rating, 0);
    return [{
      name: c.name, slug: c.slug, description: c.description,
      accessibility: c.accessibility, timezone: c.timezone,
      address: loc.address, city: loc.city, lat: loc.latitude, lng: loc.longitude,
      hoursToday: hours ? `${hours.opens.slice(0, 5)} to ${hours.closes.slice(0, 5)}` : "Closed",
      rating: c.reviews.length ? `${(total / c.reviews.length).toFixed(1)} out of 5` : "No reviews yet",
      photo: c.cafe_images.find((i) => i.kind === "exterior")?.path ?? null,
    }];
  });
}
