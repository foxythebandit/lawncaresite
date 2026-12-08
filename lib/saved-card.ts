// lib-ok: Saved cards are shared by the customer page, the visit page, the public save-card link and the Stripe webhook.
import { randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import type { Database, Tables } from '@/supabase/database.types'
import { austinDay } from './calendar-view'
import { invoicePreview, type InvoicePreview } from './visit-invoice'

// Owner decisions (3 Dec 2026): customers save a card through a link (emailed from hello@ after a
// preview, or copied/texted); staff charge it for a done visit only with one click after a preview.
export const CARD_CONSENT = 'By saving your card, you authorize QuietGreen Electric Lawn Care to charge it for completed lawn visits. You’ll get a receipt each time, and you can ask us to remove the card anytime.'
export const CARD_METHOD = 'Stripe saved card'

type Db = SupabaseClient<Database>
export type SavedCard = Tables<'customer_cards'>
export type SetupLink = Tables<'card_setup_links'>
export type CardCharge = Tables<'card_charges'>

export const setupLinkUrl = (origin: string, token: string) => `${origin.replace(/\/$/, '')}/card/${token}`

export async function activeCard(db: Db, customerId: string) {
  const { data } = await db.from('customer_cards').select('*').eq('customer_id', customerId).is('removed_at', null).maybeSingle().throwOnError()
  return data
}

/** The customer's open save-card link, made on first use. Making a link contacts nobody. */
export async function ensureSetupLink(db: Db, customerId: string): Promise<SetupLink> {
  const { data: open } = await db.from('card_setup_links').select('*').eq('customer_id', customerId).eq('status', 'open').maybeSingle().throwOnError()
  if (open) return open
  const { data } = await db.from('card_setup_links').insert({ customer_id: customerId, token: randomBytes(24).toString('base64url') })
    .select('*').single().throwOnError()
  return data
}

const h = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The save-card email; the preview and the send both use this. */
export function cardLinkEmail(name: string, url: string) {
  const first = name.trim().split(/\s+/)[0] || 'there'
  const subject = 'Save a card for your QuietGreen lawn visits'
  const text = [`Hi ${first},`, '',
    'To make paying for your lawn visits easier, you can save a card with us. It’s handled securely by Stripe; we never see your full card number.', '',
    `Save your card: ${url}`, '',
    'We only charge it for completed visits, you get a receipt every time, and you can ask us to remove it anytime.', '',
    'Questions? Just reply to this email.', '', 'QuietGreen Electric Lawn Care'].join('\n')
  const html = `<div style="font-family:sans-serif;max-width:480px;margin:auto;color:#1a3a2a"><p>Hi ${h(first)},</p>
<p>To make paying for your lawn visits easier, you can save a card with us. It’s handled securely by Stripe; we never see your full card number.</p>
<p><a href="${h(url)}" style="display:inline-block;background:#1a3a2a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Save my card</a></p>
<p>We only charge it for completed visits, you get a receipt every time, and you can ask us to remove it anytime.</p>
<p>Questions? Just reply to this email.</p><p>QuietGreen Electric Lawn Care</p></div>`
  return { subject, text, html }
}

/** Public link: opens Stripe Checkout in setup mode (no charge) for an open link. */
export async function startCardCheckout(db: Db, stripe: Pick<Stripe, 'customers' | 'checkout'>, token: string, origin: string)
  : Promise<{ url: string } | { state: 'saved' | 'invalid' }> {
  const { data: link } = await db.from('card_setup_links').select('*').eq('token', token).maybeSingle().throwOnError()
  if (!link || link.status === 'revoked') return { state: 'invalid' }
  if (link.status === 'saved') return { state: 'saved' }
  let stripeCustomer = link.stripe_customer_id
  if (!stripeCustomer) {
    const { data: customer } = await db.from('customers').select('name,email').eq('id', link.customer_id).single().throwOnError()
    const { data: earlier } = await db.from('customer_cards').select('stripe_customer_id').eq('customer_id', link.customer_id)
      .order('saved_at', { ascending: false }).limit(1).throwOnError()
    const email = customer.email?.trim().toLowerCase() || undefined
    stripeCustomer = earlier?.[0]?.stripe_customer_id
      ?? (email ? (await stripe.customers.list({ email, limit: 1 })).data[0]?.id : undefined)
      ?? (await stripe.customers.create({ email, name: customer.name ?? undefined, metadata: { crm_customer_id: link.customer_id } },
        { idempotencyKey: `card-customer/${link.id}` })).id
    await db.from('card_setup_links').update({ stripe_customer_id: stripeCustomer }).eq('id', link.id).throwOnError()
  }
  const session = await stripe.checkout.sessions.create({
    mode: 'setup', customer: stripeCustomer, payment_method_types: ['card'],
    success_url: `${setupLinkUrl(origin, token)}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin.replace(/\/$/, '')}/card/done?state=canceled`,
    custom_text: { submit: { message: CARD_CONSENT } },
    metadata: { crm_setup_link_id: link.id }, setup_intent_data: { metadata: { crm_setup_link_id: link.id } },
  })
  return { url: session.url! }
}

/** A finished setup Checkout (success redirect or webhook): saves the card on the CRM customer. */
export async function completeCardCheckout(db: Db, stripe: Pick<Stripe, 'checkout'>, sessionId: string): Promise<SavedCard | null> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent.payment_method'] })
  const linkId = session.metadata?.crm_setup_link_id
  const intent = session.setup_intent as Stripe.SetupIntent | null
  const method = intent?.payment_method as Stripe.PaymentMethod | null
  if (session.mode !== 'setup' || session.status !== 'complete' || !linkId || intent?.status !== 'succeeded' || !method) return null
  const { data, error } = await db.rpc('crm_card_save', {
    p_link_id: linkId, p_stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer!.id,
    p_payment_method_id: method.id, p_brand: method.card?.brand ?? method.type, p_last4: method.card?.last4 ?? null as unknown as string,
    p_exp_month: method.card?.exp_month ?? null as unknown as number, p_exp_year: method.card?.exp_year ?? null as unknown as number,
  })
  if (error) throw new Error(error.message)
  return data as SavedCard
}

export type ChargePreview = InvoicePreview & { card: Pick<SavedCard, 'id' | 'brand' | 'last4' | 'exp_month' | 'exp_year'> }

/** What "Charge" will take from the saved card. Talks to nobody. */
export async function chargePreview(db: Db, bookingId: string): Promise<ChargePreview | { error: string }> {
  const preview = await invoicePreview(db, bookingId)
  if ('error' in preview) return preview
  if (!preview.customerId) return { error: 'Link this visit to a customer first.' }
  const card = await activeCard(db, preview.customerId)
  if (!card) return { error: 'This customer has no saved card.' }
  return { ...preview, card: { id: card.id, brand: card.brand, last4: card.last4, exp_month: card.exp_month, exp_year: card.exp_year } }
}

export async function syncCharge(db: Db, chargeId: string | null, intent: Pick<Stripe.PaymentIntent, 'id' | 'status' | 'amount_received' | 'created'>
  & { last_payment_error?: { message?: string } | null }, failure?: string) {
  const status = intent.status === 'succeeded' ? 'succeeded' : intent.status === 'processing' ? 'processing'
    : intent.status === 'requires_action' || intent.status === 'requires_payment_method' || intent.status === 'canceled' ? 'failed' : 'charging'
  const { data, error } = await db.rpc('crm_card_charge_sync', {
    p_charge_id: chargeId as string, p_payment_intent_id: intent.id, p_status: status,
    p_amount_received: intent.amount_received / 100, p_paid_on: austinDay(new Date(intent.created * 1000)),
    p_failure: (failure ?? intent.last_payment_error?.message ?? null) as string,
  })
  if (error) throw new Error(error.message)
  return data as CardCharge | null
}

/** The staff click after the preview: one off-session charge of the saved card, never repeated on retry. */
export async function chargeSavedCard(db: Db, stripe: Pick<Stripe, 'paymentIntents'>, preview: ChargePreview, operationId: string)
  : Promise<{ charge: CardCharge } | { error: string }> {
  const current = await chargePreview(db, preview.bookingId)
  const { data: begun, error: beginError } = await db.rpc('crm_card_charge_begin', {
    p_booking_id: preview.bookingId, p_expected_updated_at: preview.expectedUpdatedAt, p_expected_paid: Number(preview.expectedPaid),
    p_operation_id: operationId, p_card_id: preview.card.id, p_amount: Number(preview.amount),
  })
  if (beginError) return { error: beginError.message }
  const row = begun as unknown as CardCharge
  if (row.status !== 'charging') return { charge: row }
  if (!('error' in current) && (current.amount !== preview.amount || current.card.id !== preview.card.id)) {
    await syncCharge(db, row.id, { id: null as unknown as string, status: 'canceled', amount_received: 0, created: Date.now() / 1000 }, 'Visit changed since the preview; nothing was charged.')
    return { error: 'The visit changed since the preview. Preview the charge again.' }
  }
  if (Date.now() - Date.parse(row.created_at) >= 23 * 60 * 60 * 1000) {
    return { error: 'This charge attempt is more than a day old. Check the payment in Stripe before trying again.' }
  }
  const { data: card } = await db.from('customer_cards').select('*').eq('id', row.card_id).single().throwOnError()
  try {
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(Number(row.amount) * 100), currency: 'usd', customer: card.stripe_customer_id,
      payment_method: card.payment_method_id, off_session: true, confirm: true, receipt_email: preview.email,
      description: `QuietGreen lawn service at ${preview.address}${preview.serviceDate ? ` on ${preview.serviceDate}` : ''}`,
      metadata: { crm_charge_id: row.id, booking_id: row.booking_id },
    }, { idempotencyKey: `card-charge/${row.id}` })
    const synced = await syncCharge(db, row.id, intent)
    if (synced?.status === 'failed') return { error: `Card not charged: ${synced.failure}` }
    return { charge: synced ?? row }
  } catch (error) {
    const stripeError = error as { type?: string; message?: string; payment_intent?: Stripe.PaymentIntent }
    if (stripeError.type === 'StripeCardError') {
      const intent = stripeError.payment_intent
      const reason = stripeError.message ?? 'Card declined'
      await syncCharge(db, row.id, intent ?? { id: null as unknown as string, status: 'canceled', amount_received: 0, created: Date.now() / 1000 }, reason)
      return { error: `Card not charged: ${reason} Send an invoice instead, or ask for a new card.` }
    }
    return { error: `Stripe did not answer (${stripeError.message ?? 'unknown error'}). Click Charge again to check; it will not charge twice.` }
  }
}

/** Detaches the card in Stripe so it can never be charged again, then removes it from the customer. */
export async function removeSavedCard(db: Db, stripe: Pick<Stripe, 'paymentMethods'>, cardId: string) {
  const { data: card } = await db.from('customer_cards').select('*').eq('id', cardId).is('removed_at', null).maybeSingle().throwOnError()
  if (!card) return { error: 'Card already removed.' }
  try {
    await stripe.paymentMethods.detach(card.payment_method_id)
  } catch (error) {
    if ((error as { code?: string }).code !== 'resource_missing' && !/not attached/i.test((error as Error).message)) throw error
  }
  await db.from('customer_cards').update({ removed_at: new Date().toISOString() }).eq('id', card.id).throwOnError()
  return { card }
}
