import { connection, NextResponse } from "next/server";
import { dbFail, fail } from "@/lib/booking";
import { createClient } from "@/lib/supabase/server";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return fail("Please log in", 401);
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.items)) return fail("Invalid cart", 400);
  const { data, error } = await db.rpc("save_order", { p_reservation: (await params).id, p_items: body.items });
  return error ? dbFail(error) : NextResponse.json({ total: data });
}
