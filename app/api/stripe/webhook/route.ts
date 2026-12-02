import Stripe from 'stripe'
import { adminDb } from '@/lib/supabase/admin'
import { handleStripeWebhook } from '@/lib/visit-invoice'

export const runtime = 'nodejs'

// Stripe dashboard → Webhooks → endpoint https://quietgreen.co/api/stripe/webhook (invoice.* events).
// Only signed events are read; each one re-reads the invoice from Stripe before the CRM changes.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const key = process.env.STRIPE_SECRET_KEY
  if (!secret || !key) return Response.json({ error: 'Webhook unavailable' }, { status: 503 })
  const raw = await request.text()
  if (raw.length > 512 * 1024) return Response.json({ error: 'Payload too large' }, { status: 413 })
  try {
    const result = await handleStripeWebhook(raw, request.headers.get('stripe-signature') ?? '', secret, new Stripe(key), adminDb())
    return Response.json(result.body, { status: result.status })
  } catch {
    return Response.json({ error: 'Not applied; Stripe will retry' }, { status: 500 })
  }
}
