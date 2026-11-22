# thatDevTerry — shared email templates

Reusable, framework-agnostic email templates and a safe Resend sender for the
portfolio apps. No project-specific code lives here — copy/import into a backend
once Resend is onboarded.

## Status

- Resend integration (`resend-email-aqua-fence`) is currently **Onboarding** —
  no projects linked, no API keys. Finish onboarding in the Vercel dashboard,
  then link the resource to the retail projects (or set `RESEND_API_KEY`).
- Until `RESEND_API_KEY` is set and `EMAILS_ENABLED=true`, `sendEmail()` runs in
  **demo mode**: it logs the rendered email and returns a fake id — no real
  email is sent. This keeps test-mode demos safe.

## Files

- `layout.js` — branded HTML/text wrapper, shared across all templates.
- `templates.js` — all email subjects + HTML + text bodies.
- `send.js` — `sendEmail()` with demo-mode guard and input validation.
- `index.js` — public exports.

## Wiring into a project (after onboarding)

1. Add `RESEND_API_KEY` (secret) and `EMAILS_ENABLED` (`true`) to the project.
2. Add `EMAIL_FROM` (e.g. `thatDevTerry <hello@thatdudeterry.com>`), verified in Resend.
3. Copy this folder into the backend (or install as a local module) and call:

```js
import { sendEmail, templates } from './email-templates/index.js';

await sendEmail({
  to: customer.email,
  ...templates.orderConfirmation({
    name: customer.name,
    items,
    total,
    orderId,
    appName: 'Forever',
  }),
});
```

4. Add `metric('email.sent', 1, { template, outcome })` (Custom Metrics) around
   the send in Vercel Functions.

## Templates

| Template | Use |
|---|---|
| `orderConfirmation` | Storefront order placed (Forever / Tomato / HolisticAsF) |
| `paymentReceipt` | Test-mode Stripe payment receipt (clearly marked TEST) |
| `bookingConfirmation` | QuickStay room booking confirmed |
| `checkInReminder` | QuickStay upcoming check-in |
| `appointmentConfirmation` | Prescripto patient appointment booked |
| `welcome` | New account / demo signup |
| `passwordReset` | Reset link (token/link passed in) |
| `timeOffDecision` | Employee time-off approved/declined |
| `adminNewOrder` | Ops notification for a new order/booking |
| `lowStock` | Ops notification for low inventory |

Every template exports `{ subject, preheader, html, text }`.

## HolisticAsF integration notes

- `notify.js` is the app-facing wrapper. It injects `appName: 'HolisticAsF'`,
  emits `metric('email.sent', 1, { template, outcome })` (bounded `template`
  and `outcome` tags), and swallows all email errors so orders/checkout never
  fail because of mail delivery.
- `send.js` only delivers to verified recipients (`hello@thatdudeterry.com`,
  the address in `EMAIL_FROM`, or a comma-separated
  `EMAIL_VERIFIED_RECIPIENTS` allowlist). Set `SEND_DEMO_EMAILS=true` to
  explicitly opt in to arbitrary recipients for local testing. Everyone else
  gets demo mode (log only, no network call), even when `EMAILS_ENABLED=true`.
