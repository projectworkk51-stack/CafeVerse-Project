// Sends the confirmation. A failed email never cancels a booking.
export async function sendConfirmation(to: string, when: string) {
  const key = process.env.RESEND_API_KEY; // server only
  if (!key) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "CafeVerse <onboarding@resend.dev>", to, subject: "Your table is confirmed",
        text: `Your table is booked for ${when}. Open "My reservations" to see your QR code.`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("Email failed:", res.status, await res.text());
  } catch (error) {
    console.error("Email failed:", error);
  }
}
