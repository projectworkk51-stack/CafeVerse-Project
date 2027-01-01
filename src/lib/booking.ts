import { NextResponse } from "next/server";

// Turns a date and time in the cafe's time zone into an exact moment
export function zonedToUtc(date: string, time: string, timeZone: string): Date | null {
  const guess = new Date(`${date}T${time}:00Z`);
  if (Number.isNaN(guess.getTime())) return null;
  const at = (zone: string) => new Date(guess.toLocaleString("en-US", { timeZone: zone })).getTime();
  return new Date(guess.getTime() - (at(timeZone) - at("UTC")));
}

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export function dbFail(error: { code?: string; message: string }) {
  if (error.code === "23P01") return fail("That table was just taken. Pick another one.", 409);
  if (error.code === "P0001") return fail(error.message, 400); // our own rule messages
  console.error(error);
  return fail("Something went wrong. Please try again.", 500);
}
