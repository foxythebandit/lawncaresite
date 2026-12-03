// Stripe visit invoices against the real migrations (PGlite): the send claims one open invoice per
// visit after rechecking the preview, and a paid invoice records one processor_verified payment.
import assert from 'node:assert/strict'
import { randomUUID as id } from 'node:crypto'
import { before, test } from 'node:test'
import { freshDb } from './pglite-db.mjs'

let db
before(async () => { db = await freshDb() })

async function call(fn, ...args) {
  const params = args.map((_, i) => `$${i + 1}`).join(',')
  const { rows } = await db.query(`select public.${fn}(${params}) as r`, args)
  return rows[0].r
}
async function doneVisit(total = '60.00') {
  const { rows: [b] } = await db.query(`insert into bookings(name, phone, address, email, status, job_total, one_time)
    values('Sam Test', '5125550111', '1 Test Ln', 'sam@example.test', 'completed', $1, true) returning id, updated_at`, [total])
  return b
}
const begin = (b, op = id(), { paid = 0, amount = 60, updatedAt = b.updated_at } = {}) =>
  call('crm_invoice_begin', b.id, updatedAt, paid, op, amount, 'sam@example.test',
    JSON.stringify([{ description: 'Mow', cents: amount * 100 }]), '2026-12-09')
const payments = async bookingId => (await db.query(
  'select amount::text, method, provenance, paid_on::text from job_payments where booking_id = $1', [bookingId])).rows
const sync = (stripeId, status, paid = 0, offStripe = 0) =>
  call('crm_invoice_sync', stripeId, status, paid, offStripe, '2026-12-03', 'QG-0001', 'https://invoice.stripe.com/i/test')

test('send claims the visit once; a retry returns the same row; a second invoice is refused', async () => {
  const b = await doneVisit()
  const op = id()
  const first = await begin(b, op)
  assert.equal(first.status, 'sending')
  assert.equal((await begin(b, op)).id, first.id)
  await assert.rejects(begin(b), /already has an open invoice/)
})

test('send refuses a visit changed or paid since the preview, and one not done', async () => {
  const b = await doneVisit()
  await assert.rejects(begin(b, id(), { updatedAt: '2020-01-01T00:00:00Z' }), /changed since the preview/)
  await call('record_job_payment', b.id, id(), '10.00', '2026-12-01', 'Cash', 'manual')
  await assert.rejects(begin(b), /payment was recorded since the preview/)
  const { rows: [open] } = await db.query(`insert into bookings(name, phone, address, status) values('A', '1', 'x', 'confirmed') returning id, updated_at`)
  await assert.rejects(begin(open), /Mark the visit done/)
})

test('paid invoice records one processor_verified payment, even when Stripe reports it twice', async () => {
  const b = await doneVisit()
  const row = await begin(b)
  await db.query(`update visit_invoices set stripe_invoice_id = 'in_paid' where id = $1`, [row.id])
  assert.equal((await sync('in_paid', 'open')).status, 'open')
  const results = await Promise.all([sync('in_paid', 'paid', 60), sync('in_paid', 'paid', 60)])
  assert.ok(results.every(r => r.status === 'paid' && r.payment_id === results[0].payment_id))
  assert.deepEqual(await payments(b.id), [{ amount: '60.00', method: 'Stripe invoice', provenance: 'processor_verified', paid_on: '2026-12-03' }])
  // A later void or replay never undoes or repeats a paid invoice.
  assert.equal((await sync('in_paid', 'void')).status, 'paid')
  await sync('in_paid', 'paid', 60)
  assert.equal((await payments(b.id)).length, 1)
  // Paid, so the visit can be invoiced again only through a new row (e.g. after a price change).
  assert.equal((await begin(b, id(), { paid: 60 })).status, 'sending')
})

test('marked paid outside Stripe records no verified payment', async () => {
  const b = await doneVisit()
  const row = await begin(b)
  await db.query(`update visit_invoices set stripe_invoice_id = 'in_cash' where id = $1`, [row.id])
  const paid = await sync('in_cash', 'paid', 60, 60)
  assert.equal(paid.status, 'paid')
  assert.equal(paid.payment_id, null)
  assert.equal(Number(paid.paid_off_stripe), 60)
  assert.deepEqual(await payments(b.id), [])
})

test('void frees the visit for a new invoice; unknown Stripe invoices are ignored', async () => {
  const b = await doneVisit()
  const row = await begin(b)
  await db.query(`update visit_invoices set stripe_invoice_id = 'in_void' where id = $1`, [row.id])
  await sync('in_void', 'open')
  const voided = await sync('in_void', 'void')
  assert.equal(voided.status, 'void')
  assert.ok(voided.closed_at)
  assert.equal((await begin(b)).status, 'sending')
  assert.equal(await sync('in_someone_else', 'paid', 99), null)
})

test('staff and customers cannot read invoices directly', async () => {
  const { rows } = await db.query(`select has_table_privilege('authenticated', 'public.visit_invoices', 'select') as a,
    has_table_privilege('anon', 'public.visit_invoices', 'select') as b,
    has_function_privilege('authenticated', 'public.crm_invoice_sync(text,text,numeric,numeric,date,text,text)', 'execute') as c`)
  assert.deepEqual(rows[0], { a: false, b: false, c: false })
})

// ── Saved cards ─────────────────────────────────────────────────────────────────────────────
async function customerVisit(total = '49.00') {
  const { rows: [c] } = await db.query(`insert into customers(name, phone, email) values('Card Test', '5125550122', 'card@example.test') returning id`)
  const { rows: [b] } = await db.query(`insert into bookings(name, phone, address, email, status, job_total, customer_id)
    values('Card Test', '5125550122', '2 Card Ln', 'card@example.test', 'completed', $1, $2) returning id, updated_at`, [total, c.id])
  const { rows: [l] } = await db.query(`insert into card_setup_links(customer_id, token) values($1, $2) returning id`, [c.id, 'x'.repeat(32) + id()])
  return { customerId: c.id, booking: b, linkId: l.id }
}
const save = (linkId, pm) => call('crm_card_save', linkId, 'cus_1', pm, 'visa', '4242', 12, 2030)
const chargeBegin = (b, cardId, op = id(), amount = 49, paid = 0) => call('crm_card_charge_begin', b.id, b.updated_at, paid, op, cardId, amount)
const chargeSync = (chargeId, status, received = 0, failure = null) =>
  call('crm_card_charge_sync', chargeId, 'pi_' + chargeId.slice(0, 8), status, received, '2026-12-03', failure)

test('a saved card is idempotent per payment method, marks the link saved and replaces the old card', async () => {
  const v = await customerVisit()
  const first = await save(v.linkId, 'pm_a_' + v.linkId)
  assert.equal((await save(v.linkId, 'pm_a_' + v.linkId)).id, first.id)
  const { rows: [link] } = await db.query('select status from card_setup_links where id = $1', [v.linkId])
  assert.equal(link.status, 'saved')
  const { rows: [l2] } = await db.query(`insert into card_setup_links(customer_id, token) values($1, $2) returning id`, [v.customerId, 'y'.repeat(32) + id()])
  const second = await save(l2.id, 'pm_b_' + v.linkId)
  const { rows } = await db.query('select id from customer_cards where customer_id = $1 and removed_at is null', [v.customerId])
  assert.deepEqual(rows.map(r => r.id), [second.id])
})

test('a successful card charge records one processor_verified payment; replays add nothing', async () => {
  const v = await customerVisit()
  const card = await save(v.linkId, 'pm_c_' + v.linkId)
  const op = id()
  assert.equal((await chargeBegin(v.booking, card.id, op)).status, 'charging')
  assert.equal((await chargeBegin(v.booking, card.id, op)).id, op)
  await assert.rejects(chargeBegin(v.booking, card.id), /in progress/)
  await assert.rejects(begin(v.booking), /card charge for this visit is in progress/)
  assert.equal((await chargeSync(op, 'succeeded', 49)).status, 'succeeded')
  await chargeSync(op, 'succeeded', 49)
  await chargeSync(op, 'failed', 0, 'late decline') // never undoes a success
  assert.deepEqual(await payments(v.booking.id), [{ amount: '49.00', method: 'Stripe saved card', provenance: 'processor_verified', paid_on: '2026-12-03' }])
  const { rows: [row] } = await db.query('select status from card_charges where id = $1', [op])
  assert.equal(row.status, 'succeeded')
})

test('a declined charge records nothing and frees the visit; charges need the active card and no open invoice', async () => {
  const v = await customerVisit()
  const card = await save(v.linkId, 'pm_d_' + v.linkId)
  const op = id()
  await chargeBegin(v.booking, card.id, op)
  const failed = await chargeSync(op, 'failed', 0, 'Your card was declined.')
  assert.deepEqual([failed.status, failed.failure, failed.payment_id], ['failed', 'Your card was declined.', null])
  assert.deepEqual(await payments(v.booking.id), [])
  const inv = await call('crm_invoice_begin', v.booking.id, v.booking.updated_at, 0, id(), 49, 'card@example.test', '[]', '2026-12-10')
  await assert.rejects(chargeBegin(v.booking, card.id), /open invoice/)
  await db.query(`update visit_invoices set status = 'void' where id = $1`, [inv.id])
  await db.query('update customer_cards set removed_at = now() where id = $1', [card.id])
  await assert.rejects(chargeBegin(v.booking, card.id), /no longer saved/)
})

test('card tables are service-role only', async () => {
  const { rows } = await db.query(`select has_table_privilege('authenticated', 'public.customer_cards', 'select') as a,
    has_table_privilege('anon', 'public.card_setup_links', 'select') as b,
    has_function_privilege('anon', 'public.crm_card_charge_begin(uuid,timestamptz,numeric,uuid,uuid,numeric)', 'execute') as c`)
  assert.deepEqual(rows[0], { a: false, b: false, c: false })
})
