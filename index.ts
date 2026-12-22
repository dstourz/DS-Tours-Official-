// Supabase Edge Function: sends an email when a new review is submitted.
// Configure RESEND_API_KEY and REVIEW_ALERT_TO as Supabase function secrets.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const payload = await req.json();
  const record = payload.record ?? payload;
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const to = Deno.env.get("REVIEW_ALERT_TO") ?? "ds0tourz@gmail.com";
  if (!apiKey) return new Response("Missing RESEND_API_KEY", { status: 500 });
  const safe = (value: unknown) => String(value ?? "").replace(/[<>]/g, "");
  const email = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "DS Tours Reviews <onboarding@resend.dev>",
      to: [to],
      subject: "New DS Tours website review — approval required",
      text: `A new review is waiting for approval.\n\nName: ${safe(record.name)}\nCountry: ${safe(record.country)}\nTour: ${safe(record.tour)}\nRating: ${safe(record.rating)} / 5\n\nReview:\n${safe(record.review)}\n\nOpen the DS Tours admin page to approve or reject it.`
    })
  });
  if (!email.ok) return new Response(await email.text(), { status: 502 });
  return new Response("Notification sent", { status: 200 });
});
