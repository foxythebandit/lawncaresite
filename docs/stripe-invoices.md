# Stripe invoices from the CRM

Owner request (2 Dec 2026): "connect stripe to my crm and utilize sending invoices out from it".

## What staff see

On a **done** visit page (`/admin/jobs/<id>`), the Payment card has **Invoice with Stripe**:

1. **Invoice with Stripe** builds a preview from the database: who it goes to (visit email, else the customer's email), one line per visit item (discounts included), minus money already recorded, the amount due and a due date 7 days out. Nothing goes to Stripe yet.
2. **Send invoice to …** creates the Stripe invoice, checks Stripe's total matches the preview, finalizes it, and has Stripe email it (Pay button + PDF). If the visit price, items or payments changed after the preview, nothing is sent and staff preview again.
3. The card lists each invoice: number, *Sent · unpaid* / *Paid* / *Void*, due date, a **View** link to Stripe's page. **Check Stripe status** re-reads it; **Void invoice** voids an unpaid one (the customer can't pay it; Stripe sends no email). A send that broke midway shows **Discard unsent invoice**, or retry Send to resume.
4. When Stripe reports the invoice paid (webhook, or Check Stripe status), the visit gets one payment: method `Stripe invoice`, provenance `processor_verified`. If Stripe reports the same thing again, nothing more is recorded. An invoice marked "paid outside Stripe" in the Stripe dashboard is shown as paid but records nothing. Record that cash/Zelle payment by hand.

Owner decisions: one invoice per visit; due in 7 days; Stripe sends the email; payment methods are whatever the Stripe invoice settings allow. Never autocharged, no recurring billing. Visits with an older (legacy) payment amount can't be invoiced. Record those by hand.

## Pieces

- Migration `supabase/migrations/20261202120000_crm_visit_invoices.sql`: `visit_invoices` table (one open invoice per visit), `crm_invoice_begin` (rechecks the preview's visit version and paid total), `crm_invoice_sync` (applies Stripe's status; records the payment once).
- `lib/visit-invoice.ts`: preview, send, discard, sync, webhook handling. Refuses a live Stripe key anywhere except the production deployment (`VERCEL_ENV=production`).
- `app/admin/invoice-actions.ts` (staff-only server actions), `app/admin/jobs/VisitInvoice.tsx` (UI), `app/api/stripe/webhook/route.ts` (signed webhook; each event re-reads the invoice from Stripe).
- Tests: `tests/visit-invoices.test.mjs` (SQL on PGlite), `tests/visit-invoice.test.ts` (lines, live-key guard, webhook signature).

## Go-live steps (owner)

1. **Merge with `npm run release`** on this branch. It applies the migration to prod, then merges. Vercel deploys `main`.
2. **Stripe webhook** (Stripe dashboard, **live** mode): Developers → Webhooks → **Add endpoint**
   - URL: `https://quietgreen.co/api/stripe/webhook`
   - Events: `invoice.finalized`, `invoice.sent`, `invoice.paid`, `invoice.payment_succeeded`, `invoice.voided`, `invoice.marked_uncollectible`
   - Save, then **Reveal** the signing secret (`whsec_…`).
3. **Vercel** → project `lawncaresite` → Settings → Environment Variables → add `STRIPE_WEBHOOK_SECRET` = that `whsec_…` for **Production**. Check `STRIPE_SECRET_KEY` in Production is the live key (`sk_live_…`). Then Deployments → latest → **Redeploy**.
4. **Stripe settings to review** (dashboard, live mode):
   - Settings → Business → **Branding**: logo, colors, business name "QuietGreen Electric Lawn Care". This is what customers see on the email.
   - Settings → Billing → **Invoices**: default payment methods for invoices (card, Apple/Google Pay, bank/ACH), and the reminder setting for one-off invoices. Reminders are emails the CRM never previews; leave them **off** unless you want Stripe to nag.
   - Settings → Customer emails: "Successful payments" sends the customer a receipt when they pay.
5. **Check it works:** in the webhook page click **Send test event** → `invoice.paid`. It should show **200** (`ignored: not a CRM invoice`). A 400 means the secret in Vercel doesn't match; a 503 means it's missing. Then invoice a real done visit (yours, with your own email) for a small amount, pay it, and watch the visit turn *Paid in full*.

## Local testing

Uses the Stripe **test** key only. With the PGlite stand-in (`node scripts/dev-pglite-api.mjs`) and a local `.env.local` that has the stand-in URL, `STAFF_EMAILS=staff@example.test`, `STRIPE_SECRET_KEY=sk_test_…` and any `STRIPE_WEBHOOK_SECRET`, a done visit with `customer@example.test` can be invoiced. Test-mode Stripe doesn't email customers. To mark it paid locally, pay it in test mode (dashboard or API with `pm_card_visa`) and either click **Check Stripe status** or post Stripe's `invoice.paid` event to `/api/stripe/webhook`, signed with the local secret. With the Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
