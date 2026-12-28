"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = { message: string };
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const fullName = text(form, "full_name");
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");
  if (fullName.length < 2 || fullName.length > 80) return { message: "Enter your name (2 to 80 characters)." };
  if (!email || password.length < 8) return { message: "Enter an email and a password of 8+ characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { full_name: fullName } },
  });
  if (error) return { message: error.message };
  if (!data.session) return { message: "Check your email to confirm your account." };
  redirect("/profile");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"), password: String(form.get("password") ?? ""),
  });
  if (error) return { message: error.message };
  redirect("/profile");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const full_name = text(form, "full_name");
  const phone = text(form, "phone");
  if (full_name.length < 2 || full_name.length > 80) return { message: "Enter your name (2 to 80 characters)." };
  if (phone && !/^\+?[0-9 ]{7,15}$/.test(phone)) return { message: "Enter a valid phone number." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("profiles").update({ full_name, phone }).eq("id", user.id);
  if (error) return { message: error.message };
  revalidatePath("/profile");
  return { message: "Profile saved." };
}
