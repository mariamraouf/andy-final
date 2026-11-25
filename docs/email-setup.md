# Email setup — the three things only you can do

The code is committed and deployed. It works right now whether or not the steps
below are done: the quote form keeps submitting through Formspree exactly as it
did before, and the only thing missing is the customer's confirmation email.
Nothing breaks while this is half-finished.

Start with the DNS. It can take up to 72 hours to verify and everything else
waits on it.

---

## Before you start: what the lookup found

`thecruzian.com` DNS is hosted at **GoDaddy** (nameservers `ns65` and
`ns66.domaincontrol.com`). Not Vercel — Vercel's own panel says
*Registrar: Third Party, Nameservers: Third Party*, and Vercel DNS is switched
off. So every record below is added in GoDaddy.

More importantly, Cruzian's real email already lives on that domain:

```
MX   mx1/2/3-usg2.ppe-hosted.com          Proofpoint
TXT  v=spf1 include:_spf-usg2.ppe-hosted.com include:secureserver.net ~all
TXT  NETORGFT21021047.onmicrosoft.com     Microsoft 365
```

**That SPF record is what lets hello@thecruzian.com reach people. Do not edit
it, replace it, or add a second `v=spf1` record to the root.** A domain is
allowed exactly one SPF record, and breaking it would stop real mail from
arriving — a far worse outcome than the problem we are solving.

This is the whole reason the sending domain is a **subdomain**. On
`send.thecruzian.com`, Resend gets its own MX and its own SPF, and never comes
near the records the business runs on.

---

## 1. Create the Resend account

Free plan: 3,000 emails a month, 100 a day, up to 1,000 newsletter contacts.
At current volumes that is nowhere near any limit, and it costs nothing.

Use **hello@thecruzian.com** as the account email, not a personal address, so
Andy and whoever comes next can get in.

---

## 2. Add the domain, then add three records at GoDaddy

In Resend: **Domains → Add Domain**, and enter **`send.thecruzian.com`** —
the subdomain, for the reason above.

Resend then shows you three records. **Copy the values from that screen.** They
are specific to this account, so do not type them from anywhere else, including
from me.

In GoDaddy: **My Products → thecruzian.com → DNS → Add New Record.**

| Type | Name | Value | Priority |
|---|---|---|---|
| MX | `send` | the MX host Resend shows | 10 |
| TXT | `send` | the SPF value, begins `v=spf1` | — |
| TXT | `resend._domainkey.send` | the DKIM key, begins `p=` | — |

**The one thing that goes wrong here.** GoDaddy's *Name* field is relative to
`thecruzian.com`, but Resend displays full hostnames. So take the name Resend
shows you, delete `.thecruzian.com` from the end, and type what is left. For
example `resend._domainkey.send.thecruzian.com` is entered as
`resend._domainkey.send`. If you paste the full hostname, GoDaddy will
silently create `resend._domainkey.send.thecruzian.com.thecruzian.com` and the
domain will never verify.

Leave TTL at whatever GoDaddy defaults to. There is no proxy setting to worry
about — that is a Cloudflare thing and you are not on Cloudflare.

DMARC is optional and not needed for this.

---

## 3. Put two values into Vercel

Project **andy-final** → **Settings → Environment Variables**, for Production
and Preview:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | create under **API Keys** in Resend, sending permission only |
| `RESEND_AUDIENCE_ID` | create an audience called *Cruzian Community*, copy its ID |

**Do not send the API key to anyone, and do not paste it into a chat.** It can
send email as Cruzian to anybody. If it ever appears outside Resend and Vercel,
delete it in Resend and issue a new one. It should travel from one browser tab
to the other and nowhere else.

Three more are optional and already have working defaults:
`MAIL_FROM` (`Cruzian <hello@send.thecruzian.com>`), `LEAD_INBOX`
(`hello@thecruzian.com`), `FORMSPREE_FORM_ID` (`xrpzrqkg`).

Then redeploy — environment variables are read at build time.

---

## Sending the newsletter

**Compose it in Resend as a Broadcast to the Cruzian Community audience.**

This is not a preference. The unsubscribe link is only real because Resend
renders it per contact and records the opt-out itself — put
`{{{RESEND_UNSUBSCRIBE_URL}}}` in the broadcast, or use Resend's built-in
unsubscribe footer, and it is handled.

The signup section on the Personal Services page now tells visitors that
**every email carries a one-click unsubscribe link.** If the newsletter is ever
sent another way — Buffer, a mail merge, hello@ directly — that sentence
becomes untrue and the list stops being compliant. Send it from Resend.

---

## What this fixes, and what it does not

Fixed, once the above is done:

- **Andy's item 6** — the customer gets a confirmation of their request.
- **Andy's item 4** — the newsletter has a genuine unsubscribe.

Unchanged on purpose:

- The three business-marketing forms (`/start`, the contact form, the service
  modal) still go to Formspree only. They have no confirmation to send, so
  there was nothing to gain by moving them before this is proven live.
- Every Personal Services submission is still mirrored to Formspree. That stays
  until a real enquiry has come through the new path.

## Verifying it afterwards

Submit the live form with your own email and check three things: the lead
arrives at hello@, the confirmation arrives in your inbox, and Formspree still
shows the same submission. If only the confirmation is missing, the Resend side
is misconfigured and no lead has been lost.
