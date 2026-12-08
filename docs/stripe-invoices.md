# Stripe invoices and saved cards in the CRM

Owner requests: "connect stripe to my crm and utilize sending invoices out from it" (2 Dec 2026) and "add an option to send a link to save their card for automatic payments" (3 Dec 2026).

## What staff see

On a **done** visit page (`/admin/jobs/<id>`), the Payment card has **Invoice with Stripe**:

1. **Invoice with Stripe** builds a preview from the database: who it goes to (visit email, else the customer's email), one line per visit item (discounts included), minus money already recorded, the amount due and a due date 7 days out. Nothing goes to Stripe yet.
2. **Send invoice to …** creates the Stripe invoice, checks Stripe's total matches the preview, finalizes it, and has Stripe email it (Pay button + PDF). If the visit price, items or payments changed after the preview, nothing is sent and staff preview again.
3. The card lists each invoice: number, *Sent · unpaid* / *Paid* / *Void*, due date, a **View** link to Stripe's page. **Check Stripe status** re-reads it; **Void invoice** voids an unpaid one (the customer can't pay it; Stripe sends no email). A send that broke midway shows **Discard unsent invoice**, or retry Send to resume.
4. When Stripe reports the invoice paid (webhook, or Check Stripe status), the visit gets one payment: method `Stripe invoice`, provenance `processor_verified`. If Stripe reports the same thing again, nothing more is recorded. An invoice marked "paid outside Stripe" in the Stripe dashboard is shown as paid but records nothing. Record that cash/Zelle payment by hand.

Owner decisions: one invoice per visit; due in 7 days; Stripe sends the email; payment methods are whatever the Stripe invoice settings allow. Never autocharged, no recurring billing. Visits with an older (legacy) payment amount can't be invoiced. Record those by hand.

## Saved cards (card on file)

On a **customer page**, the *Card on file* panel:

1. **Save-card link** makes the customer's link (`https://quietgreen.co/card/<token>`, one open link per customer, no expiry) and shows a preview: **Copy link**, **Text link**, and the exact email from hello@quietgreen.co. **Send email to …** sends it; nothing is emailed before that click. **Turn off link** disables it.
2. The customer opens the link → Stripe Checkout in *setup* mode (saves a card, charges nothing) with this wording above Save: "By saving your card, you authorize QuietGreen Electric Lawn Care to charge it for completed lawn visits. You'll get a receipt each time, and you can ask us to remove the card anytime." They land on a "Your card is saved" page and the panel shows e.g. *Visa •4242 · expires 12/30*.
3. **Remove card** detaches it in Stripe and the CRM; it can't be charged again.

On a **done visit** whose customer has a card: **Charge saved card (Visa •4242)** → preview (card, lines, amount) → **Charge $45.00 to Visa •4242**. One click, one charge (idempotent; a retry never charges twice). Stripe emails the receipt. Success records one payment: method `Stripe saved card`, `processor_verified`. A decline records nothing and shows the reason ("send an invoice instead, or ask for a new card"). A visit can't be charged while it has an open invoice, and can't be invoiced while a charge is in progress.

Owner decisions (3 Dec): charged only by that one click after a preview, never automatically when a visit is marked done; the link goes by previewed email plus copy/text; standard consent wording.

## Pieces

- Migration `supabase/migrations/20261202120000_crm_stripe_billing.sql`: `visit_invoices` (one open invoice per visit), `crm_invoice_begin` / `crm_invoice_sync`; `card_setup_links`, `customer_cards` (one active card per customer), `card_charges` (one in-flight charge per visit), `crm_card_save` / `crm_card_charge_begin` / `crm_card_charge_sync`. Every paid result records the payment once.
- `lib/visit-invoice.ts`: preview, send, discard, sync, webhook handling. Refuses a live Stripe key anywhere except the production deployment (`VERCEL_ENV=production`).
- `lib/saved-card.ts`: link, setup Checkout, save, charge preview, charge, remove. `lib/stripe-webhook.ts`: one signed webhook for invoices, saved cards and charges; each event re-reads its object from Stripe.
- `app/admin/invoice-actions.ts`, `app/admin/card-actions.ts` (staff-only server actions), `app/admin/jobs/VisitInvoice.tsx` (visit Payment card), `app/admin/customers/[id]/SavedCardPanel.tsx`, `app/card/[token]/route.ts` + `app/card/done/page.tsx` (customer's public link), `app/api/stripe/webhook/route.ts`.
- Tests: `tests/visit-invoices.test.mjs` (SQL on PGlite: invoices, saved cards, charges), `tests/visit-invoice.test.ts` (lines, live-key guard, webhook signature, charge webhook).

## Go-live steps (owner)

1. **Merge with `npm run release`** on this branch. It applies the migration to prod, then merges. Vercel deploys `main`.
2. **Stripe webhook** (Stripe dashboard, **live** mode): Developers → Webhooks → **Add endpoint**
   - URL: `https://quietgreen.co/api/stripe/webhook`
   - Events: `invoice.finalized`, `invoice.sent`, `invoice.paid`, `invoice.payment_succeeded`, `invoice.voided`, `invoice.marked_uncollectible`, `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.processing`, `payment_intent.payment_failed`
   - Save, then **Reveal** the signing secret (`whsec_…`).
3. **Vercel** → project `lawncaresite` → Settings → Environment Variables → add `STRIPE_WEBHOOK_SECRET` = that `whsec_…` for **Production**. Check `STRIPE_SECRET_KEY` in Production is the live key (`sk_live_…`). Then Deployments → latest → **Redeploy**.
4. **Stripe settings to review** (dashboard, live mode):
   - Settings → Business → **Branding**: logo, colors, business name "QuietGreen Electric Lawn Care". This is what customers see on the email.
   - Settings → Billing → **Invoices**: default payment methods for invoices (card, Apple/Google Pay, bank/ACH), and the reminder setting for one-off invoices. Reminders are emails the CRM never previews; leave them **off** unless you want Stripe to nag.
   - Settings → Customer emails: turn on **Successful payments** so customers get a receipt for invoice payments and saved-card charges.
   - Settings → Payments → **Checkout and Payment Links**: Link ("save my info") is on by default; turn it off if you only want plain cards saved.
5. **Check it works:** in the webhook page click **Send test event** → `invoice.paid`. It should show **200** (`ignored: not a CRM invoice`). A 400 means the secret in Vercel doesn't match; a 503 means it's missing. Then invoice a real done visit (yours, with your own email) for a small amount, pay it, and watch the visit turn *Paid in full*. For saved cards: send yourself the save-card link, save your card, charge a small done visit, then **Remove card**.

## Local testing

Uses the Stripe **test** key only. With the PGlite stand-in (`node scripts/dev-pglite-api.mjs`) and a local `.env.local` that has the stand-in URL, `STAFF_EMAILS=staff@example.test`, `STRIPE_SECRET_KEY=sk_test_…` and any `STRIPE_WEBHOOK_SECRET`, a done visit with `customer@example.test` can be invoiced. Test-mode Stripe doesn't email customers. To mark it paid locally, pay it in test mode (dashboard or API with `pm_card_visa`) and either click **Check Stripe status** or post Stripe's `invoice.paid` event to `/api/stripe/webhook`, signed with the local secret. Saved cards: open the link, use test card 4242 4242 4242 4242 on Stripe's sandbox page, then charge the visit. With the Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
