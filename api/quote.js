/**
 * POST /api/quote — the Personal Services quote request.
 *
 * Replaces a Formspree-only submission that could notify Cruzian but could
 * never email the customer back. Formspree stays wired in as a mirror until
 * this has been seen working in production.
 *
 * Two emails leave here, and they are not equally important:
 *
 *   1. The lead notification to Cruzian. If this fails and the Formspree
 *      mirror also fails, the enquiry is gone and the visitor must be told, so
 *      the request returns 502 and the form shows the phone number.
 *   2. The customer confirmation. If only this fails, Cruzian still has the
 *      lead, so the request succeeds and the failure is logged rather than
 *      shown. A visitor who filled the form in good faith should not be asked
 *      to do it again because our second email bounced.
 */

import {
  esc,
  clean,
  looksLikeEmail,
  sendEmail,
  mirrorToFormspree,
  readBody,
  fromAddress,
  leadInbox,
  REPLY_TO,
  PHONE,
  PHONE_HREF,
} from "./_lib.js";

const NAVY = "#0b2545";

/** A plain, table-based shell. Email clients are not browsers. */
const wrap = (heading, inner) => `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#1a1a1a;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;">
    <tr><td style="background:${NAVY};padding:20px 24px;">
      <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:.2px;">Cruzian</div>
    </td></tr>
    <tr><td style="padding:24px;">
      <h1 style="margin:0 0 16px;font-size:19px;line-height:1.3;">${heading}</h1>
      ${inner}
    </td></tr>
  </table>
</body></html>`;

const row = (label, value) => `<tr>
  <td style="padding:7px 12px 7px 0;color:#5a6a7a;font-size:13px;white-space:nowrap;vertical-align:top;">${esc(label)}</td>
  <td style="padding:7px 0;font-size:14px;font-weight:500;">${esc(value)}</td>
</tr>`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = await readBody(req);

  // The honeypot is hidden from people and irresistible to bots. Anything that
  // fills it gets a cheerful 200 and goes nowhere, because an error response
  // tells the bot it was detected.
  if (clean(body._gotcha)) return res.status(200).json({ ok: true });

  const name = clean(body.ownerName, 120);
  const email = clean(body.email, 160);
  const phone = clean(body.phone, 40);
  const zip = clean(body.zip, 10);
  const service = clean(body.service, 120);
  const budget = clean(body.budget, 60);
  const optIn = body.marketingOptIn === true || body.marketingOptIn === "on" || body.marketingOptIn === "true";

  // Mirrors the required attributes on the form itself. The browser checks
  // these first; this is the check that cannot be edited out with devtools.
  const problems = [];
  if (!name) problems.push("name");
  if (!looksLikeEmail(email)) problems.push("email");
  if (!phone) problems.push("phone");
  if (!/^\d{5}$/.test(zip)) problems.push("zip");
  if (!service) problems.push("service");
  if (problems.length) {
    return res.status(400).json({ ok: false, error: `Please check: ${problems.join(", ")}` });
  }

  const details = `<table role="presentation" cellpadding="0" cellspacing="0">
    ${row("Service", service)}
    ${row("Budget", budget || "Not given")}
    ${row("ZIP", zip)}
    ${row("Name", name)}
    ${row("Phone", phone)}
    ${row("Email", email)}
    ${row("Marketing opt-in", optIn ? "Yes" : "No")}
  </table>`;

  // Both sends are started together; neither depends on the other's result.
  const [notify, confirm] = await Promise.all([
    sendEmail({
      from: fromAddress(),
      to: [leadInbox()],
      // Replying to the notification replies to the customer, not to ourselves.
      reply_to: email,
      subject: `New quote request — ${service} — ${zip}`,
      html: wrap(
        "New quote request",
        `${details}
         <p style="margin:20px 0 0;font-size:14px;line-height:1.55;">
           Reply to this email to reach ${esc(name)} directly, or call
           <a href="tel:${esc(phone.replace(/[^\d+]/g, ""))}" style="color:${NAVY};">${esc(phone)}</a>.
         </p>`,
      ),
      text: `New quote request\n\nService: ${service}\nBudget: ${budget || "Not given"}\nZIP: ${zip}\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\nMarketing opt-in: ${optIn ? "Yes" : "No"}\n`,
    }),
    sendEmail({
      from: fromAddress(),
      to: [email],
      reply_to: REPLY_TO,
      subject: "We've got your request — Cruzian",
      html: wrap(
        `Thanks, ${esc(name.split(" ")[0] || name)} — we've got it`,
        `<p style="margin:0 0 16px;font-size:14px;line-height:1.55;">
           Here is what you sent us. Nothing is booked and nothing is owed.
         </p>
         ${details}
         <h2 style="margin:24px 0 8px;font-size:15px;">What happens now</h2>
         <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7;color:#30414f;">
           <li>We match your request with a vetted provider in your area.</li>
           <li>They price the work and we send you the quote.</li>
           <li>You decide whether to go ahead. No obligation either way.</li>
         </ol>
         <p style="margin:20px 0 0;font-size:14px;line-height:1.55;">
           If it is urgent, call us on
           <a href="${PHONE_HREF}" style="color:${NAVY};font-weight:600;">${PHONE}</a>
           or reply to this email.
         </p>`,
      ),
      // No turnaround time is promised here. We do not control the providers'
      // response times, and the site's own copy had that promise removed.
      text: `Thanks, ${name} — we've got your request.\n\nService: ${service}\nBudget: ${budget || "Not given"}\nZIP: ${zip}\n\nWhat happens now:\n1. We match your request with a vetted provider in your area.\n2. They price the work and we send you the quote.\n3. You decide whether to go ahead. No obligation either way.\n\nUrgent? Call ${PHONE} or reply to this email.\n\nCruzian\n`,
    }),
  ]);

  // The mirror is awaited so its outcome can be logged, but it can neither
  // rescue nor fail the request on its own.
  const mirror = await mirrorToFormspree({
    _subject: `New quote request — ${service} — ${zip}`,
    ownerName: name,
    email,
    phone,
    zip,
    service,
    budget,
    marketingOptIn: optIn ? "Yes" : "No",
    _source: "api/quote",
  });

  if (!notify.ok) console.error("[quote] lead notification failed:", notify.error);
  if (!confirm.ok) console.error("[quote] customer confirmation failed:", confirm.error);
  if (!mirror.ok) console.error("[quote] Formspree mirror failed:", mirror.error);

  // Only when every route to Cruzian has failed is the visitor told.
  if (!notify.ok && !mirror.ok) {
    return res.status(502).json({
      ok: false,
      error: `We could not send that through. Please call us on ${PHONE}.`,
    });
  }

  return res.status(200).json({ ok: true, confirmationSent: confirm.ok });
}
