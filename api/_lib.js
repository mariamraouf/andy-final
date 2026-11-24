/**
 * Shared helpers for the Cruzian form endpoints.
 *
 * Plain ESM JavaScript on purpose. `api/` is outside both tsconfigs, so a
 * TypeScript file here would never be type-checked by `tsc --noEmit` — it
 * would only look checked. These run on Vercel's Node runtime exactly as
 * written, with no build step and no dependencies.
 *
 * Files prefixed with `_` are not published as routes by Vercel.
 */

/** Resend's REST API. Used directly so the repo gains no dependency. */
const RESEND_EMAILS = "https://api.resend.com/emails";

/**
 * Escape a user-supplied string for interpolation into email HTML.
 *
 * Every value in these emails came from a public form, so it is hostile until
 * escaped. Without this, a name field containing markup would render as markup
 * in Cruzian's own inbox.
 */
export const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Collapse whitespace and cap length. Guards the subject line and log output. */
export const clean = (value, max = 200) =>
  String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Deliberately permissive. A regex cannot decide whether an address exists, and
 * a strict pattern rejects real addresses. This only catches the typo-grade
 * mistakes; the confirmation email bouncing is the real test.
 */
export const looksLikeEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value ?? "").trim());

/**
 * Send one email through Resend.
 *
 * Resolves to `{ ok, id, error }` rather than throwing, so a caller can decide
 * per-message whether a failure is fatal. Losing the customer's confirmation is
 * an inconvenience; losing Cruzian's lead notification is a lost customer, and
 * the two should not share a failure path.
 */
export const sendEmail = async (payload) => {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "RESEND_API_KEY is not set" };

  try {
    const res = await fetch(RESEND_EMAILS, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: body?.message || `Resend returned ${res.status}` };
    }
    return { ok: true, id: body?.id };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error calling Resend" };
  }
};

/**
 * Mirror the submission to Formspree.
 *
 * Formspree has been receiving these for months and is staying in place until
 * this endpoint has been seen to work in production. Losing a real enquiry to a
 * migration bug would be worse than the problem the migration fixes. Failures
 * here are logged and swallowed — the backstop must never be the reason a
 * submission fails.
 */
export const mirrorToFormspree = async (fields) => {
  // Defaulted rather than required. If this needed an environment variable,
  // deploying before the variables were set would leave both routes to Cruzian
  // unconfigured at once, and the form would return 502 to real visitors. With
  // a default, the worst an unconfigured deploy can do is fail to send the
  // confirmation email — exactly how the site behaves today.
  const id = process.env.FORMSPREE_FORM_ID || "xrpzrqkg";
  try {
    const res = await fetch(`https://formspree.io/f/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(fields),
    });
    return { ok: res.ok, error: res.ok ? undefined : `Formspree returned ${res.status}` };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error calling Formspree" };
  }
};

/** Read a JSON body whether or not the runtime has already parsed it. */
export const readBody = async (req) => {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (!chunks.length) return {};
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
};

/** The address shown to recipients. Set once in Vercel, not hard-coded here. */
export const fromAddress = () =>
  process.env.MAIL_FROM || "Cruzian <hello@send.thecruzian.com>";

/** Where Cruzian reads its leads. */
export const leadInbox = () => process.env.LEAD_INBOX || "hello@thecruzian.com";

export const REPLY_TO = "hello@thecruzian.com";
export const PHONE = "+1 888-619-3580";
export const PHONE_HREF = "tel:+18886193580";
