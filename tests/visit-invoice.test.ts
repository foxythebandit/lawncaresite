import assert from 'node:assert/strict'
import { test } from 'node:test'
import Stripe from 'stripe'
import { addDays, invoiceLines, invoiceStripe } from '../lib/visit-invoice'
import { handleStripeWebhook } from '../lib/stripe-webhook'

test('invoice lines use the visit items, or one line when they do not add up, less money already paid', () => {
  const items = [{ kind: 'service', description: 'Mowing', amount: '70.00' }, { kind: 'discount', description: 'First visit 30% off', amount: '-21.00' }]
  assert.deepEqual(invoiceLines(4900, items, 0, 'Dec 1, 2026'), {
    lines: [{ description: 'Mowing', cents: 7000 }, { description: 'First visit 30% off', cents: -2100 }], dueCents: 4900,
  })
  assert.deepEqual(invoiceLines(6000, items, 1000, 'Dec 1, 2026'), {
    lines: [{ description: 'Lawn service on Dec 1, 2026', cents: 6000 }, { description: 'Payment already received', cents: -1000 }], dueCents: 5000,
  })
  assert.equal(addDays('2026-12-28', 7), '2027-01-04')
})

test('a live Stripe key is refused outside the production deployment', () => {
  assert.equal(invoiceStripe({}), 'Stripe not configured.')
  assert.match(String(invoiceStripe({ STRIPE_SECRET_KEY: 'sk_live_x' })), /only used in production/)
  assert.match(String(invoiceStripe({ STRIPE_SECRET_KEY: 'rk_live_x', VERCEL_ENV: 'preview' })), /only used in production/)
  assert.ok(invoiceStripe({ STRIPE_SECRET_KEY: 'sk_live_x', VERCEL_ENV: 'production' }) instanceof Stripe)
  assert.ok(invoiceStripe({ STRIPE_SECRET_KEY: 'sk_test_x' }) instanceof Stripe)
})

// Fake db/Stripe: records which invoice the webhook applied.
function fakes(known: boolean) {
  const synced: unknown[] = []
  const db = {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: known ? { id: 'row' } : null }) }) }) }),
    rpc: async (fn: string, args: Record<string, unknown>) => { synced.push([fn, args]); return { data: { id: 'row', status: args.p_status }, error: null } },
  }
  const invoice = { id: 'in_1', status: 'paid', amount_paid: 4900, amount_paid_off_stripe: 0, number: 'QG-1',
    hosted_invoice_url: 'https://invoice.stripe.com/i/x', status_transitions: { paid_at: Date.UTC(2026, 11, 3, 3) / 1000 } }
  const stripe = { webhooks: new Stripe('sk_test_x').webhooks, invoices: { retrieve: async () => invoice } }
  return { db, stripe, synced }
}
const secret = 'whsec_test_secret'
const payload = JSON.stringify({ id: 'evt_1', object: 'event', type: 'invoice.paid', data: { object: { id: 'in_1', status: 'open' } } })
const signed = (body: string, key = secret) => new Stripe('sk_test_x').webhooks.generateTestHeaderString({ payload: body, secret: key })

test('webhook applies a signed invoice event using the invoice re-read from Stripe', async () => {
  const { db, stripe, synced } = fakes(true)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await handleStripeWebhook(payload, signed(payload), secret, stripe as any, db as any)
  assert.equal(result.status, 200)
  assert.deepEqual(synced, [['crm_invoice_sync', {
    p_stripe_invoice_id: 'in_1', p_status: 'paid', p_amount_paid: 49, p_paid_off_stripe: 0,
    p_paid_on: '2026-12-02', p_number: 'QG-1', p_hosted_url: 'https://invoice.stripe.com/i/x',
  }]])
})

test('webhook rejects a bad signature and ignores invoices the CRM did not send', async () => {
  const bad = fakes(true)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  assert.equal((await handleStripeWebhook(payload, signed(payload, 'whsec_other'), secret, bad.stripe as any, bad.db as any)).status, 400)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  assert.equal((await handleStripeWebhook(payload.replace('in_1', 'in_2'), signed(payload), secret, bad.stripe as any, bad.db as any)).status, 400)
  assert.deepEqual(bad.synced, [])
  const other = fakes(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ignored = await handleStripeWebhook(payload, signed(payload), secret, other.stripe as any, other.db as any)
  assert.deepEqual([ignored.status, other.synced], [200, []])
})

test('webhook re-reads a CRM card charge from Stripe and ignores other payments', async () => {
  const calls: unknown[] = []
  const intent = { id: 'pi_1', status: 'succeeded', amount_received: 4900, created: Date.UTC(2026, 11, 3, 18) / 1000, metadata: { crm_charge_id: 'c1' } }
  const db = { rpc: async (fn: string, args: Record<string, unknown>) => { calls.push([fn, args]); return { data: { id: 'c1', status: 'succeeded' }, error: null } } }
  const stripe = { webhooks: new Stripe('sk_test_x').webhooks, paymentIntents: { retrieve: async () => intent } }
  const body = (metadata: Record<string, string>) => JSON.stringify({ id: 'evt_2', object: 'event', type: 'payment_intent.succeeded', data: { object: { id: 'pi_1', metadata } } })
  const ours = body({ crm_charge_id: 'c1' })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await handleStripeWebhook(ours, signed(ours), secret, stripe as any, db as any)
  assert.deepEqual(result, { status: 200, body: { charge: 'c1', status: 'succeeded' } })
  assert.deepEqual(calls, [['crm_card_charge_sync', { p_charge_id: 'c1', p_payment_intent_id: 'pi_1', p_status: 'succeeded',
    p_amount_received: 49, p_paid_on: '2026-12-03', p_failure: null }]])
  const other = body({})
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  assert.equal((await handleStripeWebhook(other, signed(other), secret, stripe as any, db as any)).body.ignored, 'payment_intent.succeeded')
  assert.equal(calls.length, 1)
})
