import { connection, NextResponse } from "next/server";
import { dbFail } from "@/lib/booking";
import { saveBooking } from "@/lib/save-booking";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  await connection();
  return saveBooking(request, (await params).id);
}

export async function DELETE(_: Request, { params }: Context) {
  await connection();
  const db = await createClient();
  const { error } = await db.rpc("cancel_reservation", { p_id: (await params).id });
  return error ? dbFail(error) : NextResponse.json({ ok: true });
}
