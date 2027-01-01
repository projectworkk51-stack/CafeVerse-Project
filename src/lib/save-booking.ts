import { NextResponse } from "next/server";
import { dbFail, fail, zonedToUtc } from "@/lib/booking";
import { sendConfirmation } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";

export async function saveBooking(request: Request, changeId?: string) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return fail("Please log in", 401);

  const body = await request.json().catch(() => null);
  if (!body || typeof body.tableId !== "string" || !Number.isInteger(body.guests))
    return fail("Missing booking details", 400);
  const { data: table } = await db.from("cafe_tables").select("cafes(timezone)").eq("id", body.tableId).maybeSingle();
  const cafe = table?.cafes as unknown as { timezone: string } | undefined;
  const start = cafe && zonedToUtc(String(body.date), String(body.time), cafe.timezone);
  if (!start) return fail("Invalid table, date or time", 400);

  const args = { p_table: body.tableId, p_start: start.toISOString(), p_guests: body.guests,
    p_occasion: String(body.occasion ?? "").slice(0, 100) || null };
  const { error } = changeId
    ? await db.rpc("reschedule_reservation", { p_id: changeId, ...args })
    : await db.rpc("book_table", args);
  if (error) return dbFail(error);
  if (user.email) await sendConfirmation(user.email, `${body.date} at ${body.time}`);
  return NextResponse.json({ ok: true }, { status: changeId ? 200 : 201 });
}
