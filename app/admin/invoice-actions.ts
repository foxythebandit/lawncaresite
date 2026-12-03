'use server'

import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/staff'
import { adminDb } from '@/lib/supabase/admin'
import {
  discardVisitInvoice, invoicePreview, invoiceStripe, sendVisitInvoice, syncStripeInvoice,
  type InvoicePreview,
} from '@/lib/visit-invoice'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Result = { success: true; data?: Record<string, unknown> } | { success: false; error: string }

const message = (error: unknown) => error instanceof Error ? error.message : 'Unknown error'

/** Builds the invoice preview from the database. Talks to nobody. */
export async function previewVisitInvoice(bookingId: string): Promise<{ preview: InvoicePreview } | { error: string }> {
  await requireStaff()
  if (!UUID_RE.test(bookingId)) return { error: 'Invalid visit.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { error: stripe }
  const preview = await invoicePreview(adminDb(), bookingId)
  return 'error' in preview ? preview : { preview }
}

/** The staff click after the preview: Stripe creates the invoice and emails it to the previewed address. */
export async function sendPreviewedInvoice(preview: InvoicePreview, operationId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(preview.bookingId) || !UUID_RE.test(operationId)) return { success: false, error: 'Invalid invoice.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { success: false, error: stripe }
  const result = await sendVisitInvoice(adminDb(), stripe, preview, operationId)
  revalidatePath(`/admin/jobs/${preview.bookingId}`)
  if ('error' in result) return { success: false, error: result.error }
  return { success: true, data: { status: result.invoice.status } }
}

async function invoiceCommand(invoiceId: string, run: (row: NonNullable<Awaited<ReturnType<typeof load>>>,
  stripe: Exclude<ReturnType<typeof invoiceStripe>, string>) => Promise<string | null>): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(invoiceId)) return { success: false, error: 'Invalid invoice.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { success: false, error: stripe }
  const row = await load(invoiceId)
  if (!row) return { success: false, error: 'Invoice not found.' }
  try {
    const error = await run(row, stripe)
    return error ? { success: false, error } : { success: true }
  } catch (error) {
    return { success: false, error: message(error) }
  } finally {
    revalidatePath(`/admin/jobs/${row.booking_id}`)
  }
}

async function load(invoiceId: string) {
  const { data } = await adminDb().from('visit_invoices').select('*').eq('id', invoiceId).maybeSingle().throwOnError()
  return data
}

/** Re-reads the invoice from Stripe (same path as the webhook). */
export async function refreshVisitInvoice(invoiceId: string): Promise<Result> {
  return invoiceCommand(invoiceId, async (row, stripe) => {
    if (!row.stripe_invoice_id) return 'Stripe has no invoice for this yet.'
    await syncStripeInvoice(adminDb(), await stripe.invoices.retrieve(row.stripe_invoice_id))
    return null
  })
}

/** Voids an open invoice so the customer can no longer pay it. Stripe sends no email for a void. */
export async function voidVisitInvoice(invoiceId: string): Promise<Result> {
  return invoiceCommand(invoiceId, async (row, stripe) => {
    if (row.status !== 'open' || !row.stripe_invoice_id) return 'Only an open invoice can be voided.'
    await syncStripeInvoice(adminDb(), await stripe.invoices.voidInvoice(row.stripe_invoice_id))
    return null
  })
}

/** Drops a send that never reached the customer, so the visit can be invoiced again. */
export async function discardUnsentInvoice(invoiceId: string): Promise<Result> {
  return invoiceCommand(invoiceId, async (row, stripe) => (await discardVisitInvoice(adminDb(), stripe, row)).error ?? null)
}
