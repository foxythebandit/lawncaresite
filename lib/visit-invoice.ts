// lib-ok: Stripe visit invoices are shared by the staff visit page actions and the signed Stripe webhook.
import type { SupabaseClient } from '@supabase/supabase-js'
import Stripe from 'stripe'
import type { Database, Tables } from '@/supabase/database.types'
import { austinDay, dateLabel } from './calendar-view'
import { centsAmount, jobPrice, moneyCents } from './crm-jobs'

// Owner decisions (2 Dec 2026): one invoice per visit, due in 7 days, Stripe emails it, payment
// methods come from the Stripe dashboard's invoice settings. Never autocharged.
export const INVOICE_DAYS_DUE = 7
export const INVOICE_METHOD = 'Stripe invoice'

type Db = SupabaseClient<Database>
export type VisitInvoice = Tables<'visit_invoices'>
export type InvoiceLine = { description: string; cents: number }
export type InvoicePreview = {
  bookingId: string; expectedUpdatedAt: string; expectedPaid: string
  email: string; name: string; address: string; serviceDate: string | null
  lines: InvoiceLine[]; amount: string; dueOn: string
}
type StripeInvoices = Pick<Stripe, 'customers' | 'invoices' | 'invoiceItems'>

/** Refuses a live key anywhere but the production deployment, so dev and previews can't bill anyone. */
export function invoiceStripe(env: Record<string, string | undefined> = process.env): Stripe | string {
  const key = env.STRIPE_SECRET_KEY
  if (!key) return 'Stripe not configured.'
  if (/^[sr]k_live_/.test(key) && env.VERCEL_ENV !== 'production') return 'A live Stripe key is only used in production. Use a test key (sk_test_…) here.'
  return new Stripe(key)
}

export function addDays(day: string, count: number) {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + count)
  return d.toISOString().slice(0, 10)
}

const signedCents = (value: number | string) => {
  const text = String(value).trim()
  return text.startsWith('-') ? -moneyCents(text.slice(1)) : moneyCents(text)
}

/** Invoice lines for the unpaid part of a visit: its saved items (or one line), less money already recorded. */
export function invoiceLines(totalCents: number, items: { kind: string; description: string; amount: number | string }[],
  paidCents: number, serviceDate: string | null): { lines: InvoiceLine[]; dueCents: number } {
  const itemLines = items.map(item => ({ description: item.description.trim(), cents: signedCents(item.amount) }))
  const itemsMatch = itemLines.length > 0 && itemLines.reduce((sum, line) => sum + line.cents, 0) === totalCents
  const lines = itemsMatch ? itemLines
    : [{ description: `Lawn service${serviceDate ? ` on ${serviceDate}` : ''}`, cents: totalCents }]
  if (paidCents > 0) lines.push({ description: 'Payment already received', cents: -paidCents })
  return { lines, dueCents: totalCents - paidCents }
}

export async function openVisitInvoice(db: Db, bookingId: string) {
  const { data } = await db.from('visit_invoices').select('*').eq('booking_id', bookingId)
    .in('status', ['sending', 'open']).maybeSingle().throwOnError()
  return data
}

/** What Send will create, rebuilt from the database each time. Nothing is sent to Stripe here. */
export async function invoicePreview(db: Db, bookingId: string, today = austinDay()): Promise<InvoicePreview | { error: string }> {
  const { data: booking } = await db.from('bookings')
    .select('id,name,address,email,status,updated_at,customer_id,confirmed_date,completed_at,job_total,first_visit_price,price_per_visit,amount_charged')
    .eq('id', bookingId).maybeSingle().throwOnError()
  if (!booking) return { error: 'Visit not found.' }
  if (booking.status !== 'completed') return { error: 'Mark the visit done before invoicing it.' }
  if (booking.amount_charged != null) return { error: 'This visit has an older payment record. Record any remaining payment by hand.' }
  if (await openVisitInvoice(db, bookingId)) return { error: 'This visit already has an open invoice.' }
  const [{ data: items }, { data: payments }, customer] = await Promise.all([
    db.from('job_items').select('kind,description,amount').eq('booking_id', bookingId).order('created_at').order('id').throwOnError(),
    db.from('job_payments').select('amount').eq('booking_id', bookingId).throwOnError(),
    booking.customer_id && !booking.email?.trim()
      ? db.from('customers').select('email').eq('id', booking.customer_id).maybeSingle().throwOnError() : { data: null },
  ])
  const email = (booking.email?.trim() || customer.data?.email?.trim() || '').toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Add the customer’s email to the visit first.' }
  const paidCents = (payments ?? []).reduce((sum, row) => sum + moneyCents(String(row.amount)), 0)
  const serviceDay = booking.confirmed_date ?? booking.completed_at?.slice(0, 10) ?? null
  const serviceDate = serviceDay ? dateLabel(serviceDay, { month: 'short', day: 'numeric', year: 'numeric' }) : null
  const { lines, dueCents } = invoiceLines(moneyCents(jobPrice(booking).toFixed(2)), items ?? [], paidCents, serviceDate)
  if (dueCents <= 0) return { error: 'Nothing is owed on this visit.' }
  return {
    bookingId, expectedUpdatedAt: booking.updated_at, expectedPaid: centsAmount(paidCents),
    email, name: booking.name, address: booking.address, serviceDate,
    lines, amount: centsAmount(dueCents), dueOn: addDays(today, INVOICE_DAYS_DUE),
  }
}

/** Applies Stripe's current view of an invoice to the CRM; a paid invoice records its payment once. */
export async function syncStripeInvoice(db: Db, invoice: Stripe.Invoice): Promise<VisitInvoice | null> {
  const paidAt = invoice.status_transitions?.paid_at
  const { data, error } = await db.rpc('crm_invoice_sync', {
    p_stripe_invoice_id: invoice.id,
    p_status: invoice.status ?? 'draft',
    p_amount_paid: invoice.amount_paid / 100,
    p_paid_off_stripe: (invoice.amount_paid_off_stripe ?? 0) / 100,
    p_paid_on: (paidAt ? austinDay(new Date(paidAt * 1000)) : null) as string,
    p_number: invoice.number as string,
    p_hosted_url: (invoice.hosted_invoice_url ?? null) as string,
  })
  if (error) throw new Error(error.message)
  return data as VisitInvoice | null
}

/** Creates, finalizes and sends the Stripe invoice for a previewed visit. Safe to retry with the same operation. */
export async function sendVisitInvoice(db: Db, stripe: StripeInvoices, preview: InvoicePreview, operationId: string,
  now = Date.now()): Promise<{ invoice: VisitInvoice } | { error: string }> {
  const current = await invoicePreview(db, preview.bookingId)
  const { data: begun, error: beginError } = await db.rpc('crm_invoice_begin', {
    p_booking_id: preview.bookingId, p_expected_updated_at: preview.expectedUpdatedAt, p_expected_paid: Number(preview.expectedPaid),
    p_operation_id: operationId, p_amount: Number(preview.amount), p_email: preview.email,
    p_lines: preview.lines, p_due_on: preview.dueOn,
  })
  if (beginError) return { error: beginError.message }
  let row = begun as unknown as VisitInvoice
  if (row.status !== 'sending') return { invoice: row }
  // A first attempt must match what the database says now; a retry resumes the saved row.
  if (!row.stripe_invoice_id && ('error' in current ? !/open invoice/.test(current.error)
    : current.amount !== preview.amount || current.email !== preview.email || JSON.stringify(current.lines) !== JSON.stringify(preview.lines))) {
    await db.from('visit_invoices').update({ status: 'discarded', closed_at: new Date(now).toISOString() }).eq('id', row.id).eq('status', 'sending')
    return { error: 'The visit changed since the preview. Preview the invoice again.' }
  }
  if (now - Date.parse(row.created_at) >= 23 * 60 * 60 * 1000) {
    return { error: 'This send is more than a day old. Check Stripe, then discard it and invoice again.' }
  }
  const key = (step: string) => ({ idempotencyKey: `visit-invoice/${operationId}/${step}` })
  const lines = row.lines as InvoiceLine[]
  const cents = Math.round(Number(row.amount) * 100)
  try {
    let customerId = row.stripe_customer_id
    if (!customerId) {
      const found = await stripe.customers.list({ email: row.email, limit: 1 })
      customerId = found.data[0]?.id ?? (await stripe.customers.create({ email: row.email, name: preview.name,
        metadata: { source: 'quietgreen-crm' } }, key('customer'))).id
      await db.from('visit_invoices').update({ stripe_customer_id: customerId }).eq('id', row.id).throwOnError()
    }
    let invoice = row.stripe_invoice_id ? await stripe.invoices.retrieve(row.stripe_invoice_id)
      : await stripe.invoices.create({
        customer: customerId, collection_method: 'send_invoice', days_until_due: INVOICE_DAYS_DUE,
        auto_advance: false, pending_invoice_items_behavior: 'exclude', currency: 'usd',
        description: `QuietGreen lawn service at ${preview.address}${preview.serviceDate ? ` on ${preview.serviceDate}` : ''}`,
        footer: 'Thank you for choosing QuietGreen Electric Lawn Care. Questions? Reply to hello@quietgreen.co.',
        metadata: { crm_invoice_id: row.id, booking_id: row.booking_id },
      }, key('invoice'))
    if (!row.stripe_invoice_id) {
      await db.from('visit_invoices').update({ stripe_invoice_id: invoice.id }).eq('id', row.id).throwOnError()
      row = { ...row, stripe_invoice_id: invoice.id }
    }
    if (invoice.status === 'draft') {
      for (const [i, line] of lines.entries()) {
        await stripe.invoiceItems.create({ customer: customerId, invoice: invoice.id, currency: 'usd',
          amount: line.cents, description: line.description }, key(`item-${i}`))
      }
      invoice = await stripe.invoices.retrieve(invoice.id)
      if (invoice.total !== cents) {
        await stripe.invoices.del(invoice.id)
        await db.from('visit_invoices').update({ status: 'discarded', closed_at: new Date(now).toISOString() }).eq('id', row.id)
        return { error: `Stripe totaled ${centsAmount(invoice.total)} instead of ${row.amount}. Nothing was sent.` }
      }
      invoice = await stripe.invoices.finalizeInvoice(invoice.id, { auto_advance: false }, key('finalize'))
    }
    if (invoice.status === 'open') invoice = await stripe.invoices.sendInvoice(invoice.id, {}, key('send'))
    const synced = await syncStripeInvoice(db, invoice)
    return { invoice: synced ?? row }
  } catch (error) {
    return { error: `Stripe did not finish: ${error instanceof Error ? error.message : 'unknown error'}. Retry Send to resume.` }
  }
}

/** Gives up on a send that never reached the customer (no Stripe invoice, or still a Stripe draft). */
export async function discardVisitInvoice(db: Db, stripe: StripeInvoices, row: VisitInvoice): Promise<{ error?: string }> {
  if (row.status !== 'sending') return { error: 'Only an unsent invoice can be discarded.' }
  if (row.stripe_invoice_id) {
    const invoice = await stripe.invoices.retrieve(row.stripe_invoice_id)
    if (invoice.status !== 'draft') {
      await syncStripeInvoice(db, invoice)
      return { error: 'Stripe already finalized this invoice. Its status is updated; void it instead.' }
    }
    await stripe.invoices.del(invoice.id)
  }
  await db.from('visit_invoices').update({ status: 'discarded', closed_at: new Date().toISOString() })
    .eq('id', row.id).eq('status', 'sending').throwOnError()
  return {}
}

/** Verified Stripe webhook: re-reads the invoice from Stripe and applies it. */
export async function handleStripeWebhook(raw: string, signature: string, secret: string,
  stripe: Pick<Stripe, 'webhooks' | 'invoices'>, db: Db): Promise<{ status: number; body: Record<string, unknown> }> {
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret)
  } catch {
    return { status: 400, body: { error: 'Invalid signature' } }
  }
  if (!event.type.startsWith('invoice.')) return { status: 200, body: { ignored: event.type } }
  const sent = event.data.object as Stripe.Invoice
  const { data: known } = await db.from('visit_invoices').select('id').eq('stripe_invoice_id', sent.id!).maybeSingle()
  if (!known) return { status: 200, body: { ignored: 'not a CRM invoice' } }
  const invoice = await stripe.invoices.retrieve(sent.id!)
  const row = await syncStripeInvoice(db, invoice)
  return { status: 200, body: { invoice: row?.id ?? null, status: row?.status ?? null } }
}
