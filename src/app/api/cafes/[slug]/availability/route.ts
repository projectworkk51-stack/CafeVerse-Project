import { connection, NextResponse } from "next/server";
import { dbFail, fail, zonedToUtc } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const db = await createClient();
  const { data: cafe } = await db.from("cafes").select("id, timezone").eq("slug", slug).maybeSingle();
  if (!cafe) return fail("Cafe not found", 404);
  const start = zonedToUtc(query.get("date") ?? "", query.get("time") ?? "", cafe.timezone);
  if (!start) return fail("Choose a date and time", 400);
  const { data, error } = await db.rpc("table_availability", { p_cafe: cafe.id, p_start: start.toISOString() });
  return error ? dbFail(error) : NextResponse.json({ tables: data, cafeId: cafe.id });
}
