'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/staff'
import { adminDb } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email'
import { invoiceStripe } from '@/lib/visit-invoice'
import {
  cardLinkEmail, chargePreview, chargeSavedCard, ensureSetupLink, removeSavedCard, setupLinkUrl, syncCharge,
  type ChargePreview,
} from '@/lib/saved-card'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
type Result = { success: true; data?: Record<string, unknown> } | { success: false; error: string }
export type CardLinkPreview = { linkId: string; url: string; to: string | null; subject: string; text: string; html: string }

/** Customers always get the quietgreen.co link in production, even if staff opened the CRM on another address. */
async function origin() {
  if (process.env.VERCEL_ENV === 'production') return 'https://quietgreen.co'
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'quietgreen.co'
  const proto = h.get('x-forwarded-proto') ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https')
  return `${proto}://${host}`
}

/** Makes (or reuses) the customer's save-card link and builds the email preview. Sends nothing. */
export async function prepareCardLink(customerId: string): Promise<{ preview: CardLinkPreview } | { error: string }> {
  await requireStaff()
  if (!UUID_RE.test(customerId)) return { error: 'Invalid customer.' }
  const db = adminDb()
  const { data: customer } = await db.from('customers').select('name,email').eq('id', customerId).maybeSingle().throwOnError()
  if (!customer) return { error: 'Customer not found.' }
  const link = await ensureSetupLink(db, customerId)
  const url = setupLinkUrl(await origin(), link.token)
  const email = customer.email?.trim().toLowerCase() || null
  return { preview: { linkId: link.id, url, to: email && EMAIL_RE.test(email) ? email : null, ...cardLinkEmail(customer.name ?? '', url) } }
}

/** The staff click after the preview: emails the save-card link from hello@quietgreen.co. */
export async function sendCardLinkEmail(customerId: string, preview: CardLinkPreview, operationId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(customerId) || !UUID_RE.test(operationId) || !UUID_RE.test(preview.linkId)) return { success: false, error: 'Invalid request.' }
  if (!process.env.RESEND_API_KEY) return { success: false, error: 'Email is not configured.' }
  const db = adminDb()
  const [{ data: customer }, { data: link }] = await Promise.all([
    db.from('customers').select('name,email').eq('id', customerId).maybeSingle().throwOnError(),
    db.from('card_setup_links').select('*').eq('id', preview.linkId).eq('customer_id', customerId).maybeSingle().throwOnError(),
  ])
  const to = customer?.email?.trim().toLowerCase()
  if (!customer || !link || link.status !== 'open') return { success: false, error: 'This link changed. Make the link again.' }
  if (!to || to !== preview.to) return { success: false, error: 'The customer’s email changed since the preview. Preview again.' }
  const url = setupLinkUrl(new URL(preview.url).origin, link.token)
  if (url !== preview.url) return { success: false, error: 'This link changed. Preview again.' }
  const content = cardLinkEmail(customer.name ?? '', url)
  const { error } = await sendEmail({ from: 'QuietGreen <hello@quietgreen.co>', to, replyTo: 'hello@quietgreen.co', ...content },
    { idempotencyKey: `card-link/${operationId}` })
  if (error) return { success: false, error: `Email not sent: ${error.message}` }
  await db.from('card_setup_links').update({ emailed_to: to, emailed_at: new Date().toISOString() }).eq('id', link.id).throwOnError()
  revalidatePath(`/admin/customers/${customerId}`)
  return { success: true }
}

/** Turns off the open link (for example if it was sent to the wrong person). */
export async function revokeCardLink(customerId: string, linkId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(customerId) || !UUID_RE.test(linkId)) return { success: false, error: 'Invalid request.' }
  await adminDb().from('card_setup_links').update({ status: 'revoked' }).eq('id', linkId).eq('customer_id', customerId).eq('status', 'open').throwOnError()
  revalidatePath(`/admin/customers/${customerId}`)
  return { success: true }
}

/** Removes the saved card in Stripe and the CRM; it can't be charged afterwards. */
export async function removeCustomerCard(customerId: string, cardId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(customerId) || !UUID_RE.test(cardId)) return { success: false, error: 'Invalid request.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { success: false, error: stripe }
  try {
    const result = await removeSavedCard(adminDb(), stripe, cardId)
    if ('error' in result) return { success: false, error: result.error! }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Stripe did not answer.' }
  }
  revalidatePath(`/admin/customers/${customerId}`)
  return { success: true }
}

/** What "Charge saved card" will take. Talks to nobody. */
export async function previewCardCharge(bookingId: string): Promise<{ preview: ChargePreview } | { error: string }> {
  await requireStaff()
  if (!UUID_RE.test(bookingId)) return { error: 'Invalid visit.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { error: stripe }
  const preview = await chargePreview(adminDb(), bookingId)
  return 'error' in preview ? preview : { preview }
}

/** The staff click after the preview: charges the saved card once. */
export async function chargePreviewedCard(preview: ChargePreview, operationId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(preview.bookingId) || !UUID_RE.test(operationId) || !UUID_RE.test(preview.card.id)) return { success: false, error: 'Invalid charge.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { success: false, error: stripe }
  const result = await chargeSavedCard(adminDb(), stripe, preview, operationId)
  revalidatePath(`/admin/jobs/${preview.bookingId}`)
  if ('error' in result) return { success: false, error: result.error }
  return { success: true, data: { status: result.charge.status } }
}

/** Re-reads a processing charge from Stripe (same path as the webhook). */
export async function refreshCardCharge(chargeId: string): Promise<Result> {
  await requireStaff()
  if (!UUID_RE.test(chargeId)) return { success: false, error: 'Invalid charge.' }
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return { success: false, error: stripe }
  const db = adminDb()
  const { data: charge } = await db.from('card_charges').select('id,booking_id,payment_intent_id').eq('id', chargeId).maybeSingle().throwOnError()
  if (!charge?.payment_intent_id) return { success: false, error: 'Stripe has no payment for this charge.' }
  await syncCharge(db, charge.id, await stripe.paymentIntents.retrieve(charge.payment_intent_id))
  revalidatePath(`/admin/jobs/${charge.booking_id}`)
  return { success: true }
}
