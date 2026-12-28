import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "customer" | "owner" | "admin";

export async function requireProfile(allowed?: Role[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles").select("full_name, phone, role").eq("id", user.id).single();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  if (allowed && !allowed.includes(profile.role as Role)) redirect("/profile");

  return { email: user.email, ...profile };
}
