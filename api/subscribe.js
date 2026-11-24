/**
 * POST /api/subscribe — "Join the Cruzian Community" mailing list.
 *
 * This adds the address to a Resend Audience and nothing else. It deliberately
 * does not send the newsletter itself, because that choice is what gives the
 * list a working unsubscribe:
 *
 *   - A Broadcast sent to an Audience renders {{{RESEND_UNSUBSCRIBE_URL}}} per
 *     contact, and Resend marks the contact unsubscribed when it is clicked.
 *     No code of ours, nothing to forget, nothing to get wrong.
 *   - Sending the same newsletter through POST /emails would make it our job to
 *     host an unsubscribe page, record the opt-out, and honour it on every
 *     later send. That is three new ways to email someone who asked us to stop.
 *
 * So the newsletter is composed in Resend as a Broadcast. This endpoint only
 * ever grows the list.
 *
 * Single opt-in: the box on the form is unchecked by default and the list has a
 * one-click unsubscribe, which is what CAN-SPAM asks for. If Cruzian ever
 * markets into the EU, this is the place to add a confirmation step.
 */

import { clean, looksLikeEmail, mirrorToFormspree, readBody } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = await readBody(req);
  if (clean(body._gotcha)) return res.status(200).json({ ok: true });

  const email = clean(body.email, 160);
  const name = clean(body.ownerName, 120);
  const source = clean(body.form_location, 60) || "website";

  if (!looksLikeEmail(email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }

  const key = process.env.RESEND_API_KEY;
  const audience = process.env.RESEND_AUDIENCE_ID;

  let added = { ok: false, error: "RESEND_API_KEY or RESEND_AUDIENCE_ID is not set" };
  if (key && audience) {
    try {
      const resendRes = await fetch(
        `https://api.resend.com/audiences/${encodeURIComponent(audience)}/contacts`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            first_name: name.split(" ")[0] || undefined,
            unsubscribed: false,
          }),
        },
      );
      const payload = await resendRes.json().catch(() => ({}));
      // Resend treats re-adding an existing contact as success. Someone
      // subscribing twice should see the same thing they saw the first time.
      added = resendRes.ok
        ? { ok: true }
        : { ok: false, error: payload?.message || `Resend returned ${resendRes.status}` };
    } catch (err) {
      added = { ok: false, error: err?.message || "Network error calling Resend" };
    }
  }

  // The mirror is what makes this safe to ship before the Audience is proven:
  // if Resend rejects the contact, the address still lands somewhere a human
  // reads, rather than being silently dropped.
  const mirror = await mirrorToFormspree({
    _subject: `Newsletter signup — ${source}`,
    email,
    ownerName: name,
    form_location: source,
    _source: "api/subscribe",
  });

  if (!added.ok) console.error("[subscribe] Resend audience add failed:", added.error);
  if (!mirror.ok) console.error("[subscribe] Formspree mirror failed:", mirror.error);

  if (!added.ok && !mirror.ok) {
    return res.status(502).json({ ok: false, error: "We could not sign you up just then. Please try again." });
  }

  return res.status(200).json({ ok: true });
}
