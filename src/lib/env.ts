export function supabaseEnv() {
  // Next.js only exposes NEXT_PUBLIC_ variables when written out in full.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Missing Supabase variables. Check .env.local and restart the server.");
  }
  return { url, key };
}
