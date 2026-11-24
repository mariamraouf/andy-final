# Email setup — the three things only you can do

The code is committed (`a0486de`). It is **not deployed and not live**. Once
deployed it works whether or not the steps below are done: the quote form keeps
submitting through Formspree exactly as it does today, and the only thing
missing is the customer's confirmation email. Nothing breaks while this is
half-finished.

The order matters: DNS can take up to 72 hours to verify, so start it first.

---

## 1. Create the Resend account

Free plan: 3,000 emails a month, 100 a day, up to 1,000 newsletter contacts.
At one enquiry a month that is not close to any limit, and $0.

Use **hello@thecruzian.com** as the account email, not a personal address, so
Andy and anyone after you can get in.

---

## 2. Add the domain and copy its DNS records

In Resend: **Domains → Add Domain**, and enter **`send.thecruzian.com`**, not
`thecruzian.com`.

The subdomain is deliberate. It keeps the reputation of marketing email separate
from the mailbox the business actually runs on, so a bad newsletter send can
never affect whether a normal email from hello@ reaches an inbox.

Resend then shows you **three records**. Copy the values from that screen — do
not type them from anywhere else, including from me. They are specific to this
account.

| Type | Name | Notes |
|---|---|---|
| MX | `send` | priority 10 |
| TXT | `send` | the SPF record, begins `v=spf1` |
| TXT | `resend._domainkey` | the DKIM key, begins `p=` |

**If the DNS is on Cloudflare:** set the DKIM record's proxy status to **DNS
only** (grey cloud, not orange). Proxied, it will never verify. Cloudflare also
offers a one-click option from Resend's domain page that adds all three for you.

DMARC is optional and not needed for this.

---

## 3. Put two values into Vercel

**Project → Settings → Environment Variables**, for Production and Preview:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | create it in Resend under **API Keys**, sending permission only |
| `RESEND_AUDIENCE_ID` | create an audience called *Cruzian Community*, then copy its ID |

**Do not send me the API key, and do not paste it into this chat.** It can send
email as Cruzian. If it ever appears anywhere other than Resend and Vercel,
delete it in Resend and make a new one.

Three more are optional and already have working defaults:
`MAIL_FROM` (`Cruzian <hello@send.thecruzian.com>`), `LEAD_INBOX`
(`hello@thecruzian.com`), `FORMSPREE_FORM_ID` (`xrpzrqkg`).

Then redeploy, because environment variables are read at build time.

---

## Sending the newsletter

**Compose it in Resend as a Broadcast to the Cruzian Community audience.**

This is not a preference. The unsubscribe link is only real because Resend
renders it per contact and records the opt-out itself — put
`{{{RESEND_UNSUBSCRIBE_URL}}}` in the broadcast, or use Resend's built-in
unsubscribe footer, and it is handled.

The signup section on the Personal Services page now tells visitors that
**every email carries a one-click unsubscribe link.** If the newsletter is ever
sent some other way — Buffer, a mail merge, hello@ directly — that sentence
becomes untrue and the list is no longer compliant. Send it from Resend.

---

## What this does and does not fix

Fixed, once deployed and configured:

- **Andy's item 6** — the customer gets a confirmation of their request.
- **Andy's item 4** — the newsletter has a genuine unsubscribe.

Not changed:

- The three business-marketing forms (`/start`, the contact form, the service
  modal) still go to Formspree only. They have no confirmation to send, so
  there was nothing to gain by moving them before this is proven live.
- Every Personal Services submission is still mirrored to Formspree. That stays
  until a real enquiry has come through the new path. Run both, then cut over.

## Verifying it after deploy

Submit the live form with your own email and check three things: the lead lands
in hello@, the confirmation lands in your inbox, and Formspree still shows the
same submission. If the confirmation is the only one missing, the Resend side is
misconfigured and no lead has been lost.
