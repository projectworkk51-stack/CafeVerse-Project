import { connection, NextResponse } from "next/server";
import { supabaseEnv } from "@/lib/env";

export async function GET() {
  await connection(); // run on every request, never at build time
  try {
    const { url, key } = supabaseEnv();
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Supabase answered ${res.status}. Check your URL and key.` },
        { status: 502 },
      );
    }
    return NextResponse.json({ ok: true, supabase: "connected" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
