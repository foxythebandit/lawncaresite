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
