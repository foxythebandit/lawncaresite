// lib-ok: One signed Stripe webhook feeds both visit invoices and saved-card charges.
import type { SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import type { Database } from '@/supabase/database.types'
import { completeCardCheckout, syncCharge } from './saved-card'
import { syncStripeInvoice } from './visit-invoice'

type WebhookStripe = Pick<Stripe, 'webhooks' | 'invoices' | 'checkout' | 'paymentIntents'>

/** Verifies the signature, then re-reads the object from Stripe before changing the CRM. */
export async function handleStripeWebhook(raw: string, signature: string, secret: string,
  stripe: WebhookStripe, db: SupabaseClient<Database>): Promise<{ status: number; body: Record<string, unknown> }> {
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret)
  } catch {
    return { status: 400, body: { error: 'Invalid signature' } }
  }
  const object = event.data.object as { id?: string; object?: string; mode?: string; metadata?: Record<string, string> | null }
  if (event.type.startsWith('invoice.') && object.id) {
    const { data: known } = await db.from('visit_invoices').select('id').eq('stripe_invoice_id', object.id).maybeSingle()
    if (!known) return { status: 200, body: { ignored: 'not a CRM invoice' } }
    const row = await syncStripeInvoice(db, await stripe.invoices.retrieve(object.id))
    return { status: 200, body: { invoice: row?.id ?? null, status: row?.status ?? null } }
  }
  if (event.type === 'checkout.session.completed' && object.mode === 'setup' && object.id && object.metadata?.crm_setup_link_id) {
    const card = await completeCardCheckout(db, stripe, object.id)
    return { status: 200, body: { card: card?.id ?? null } }
  }
  if (event.type.startsWith('payment_intent.') && object.id && object.metadata?.crm_charge_id) {
    const charge = await syncCharge(db, object.metadata.crm_charge_id, await stripe.paymentIntents.retrieve(object.id))
    return { status: 200, body: { charge: charge?.id ?? null, status: charge?.status ?? null } }
  }
  return { status: 200, body: { ignored: event.type } }
}
