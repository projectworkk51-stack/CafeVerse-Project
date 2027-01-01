import { connection } from "next/server";
import { saveBooking } from "@/lib/save-booking";

export async function POST(request: Request) {
  await connection();
  return saveBooking(request);
}
