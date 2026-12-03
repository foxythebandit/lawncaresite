'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Tables } from '@/supabase/database.types'
import type { InvoicePreview } from '@/lib/visit-invoice'
import type { ChargePreview } from '@/lib/saved-card'
import { dateLabel } from '@/lib/calendar-view'
import { cardLabel, formatMoney } from '@/lib/crm-jobs'
import { uuid } from '@/lib/uuid'
import { chargePreviewedCard, previewCardCharge, refreshCardCharge } from '../card-actions'
import { discardUnsentInvoice, previewVisitInvoice, refreshVisitInvoice, sendPreviewedInvoice, voidVisitInvoice } from '../invoice-actions'

export type InvoiceRow = Pick<Tables<'visit_invoices'>, 'id' | 'status' | 'amount' | 'email' | 'due_on' | 'number' | 'hosted_url' | 'sent_at' | 'paid_off_stripe' | 'created_at'>

export type ChargeRow = Pick<Tables<'card_charges'>, 'id' | 'status' | 'amount' | 'failure' | 'created_at'>
const CHARGE_STATUS: Record<string, string> = { charging: 'Charging…', processing: 'Processing', succeeded: 'Paid', failed: 'Not charged' }
const STATUS: Record<string, string> = {
  sending: 'Not sent yet', open: 'Sent · unpaid', paid: 'Paid', void: 'Void', uncollectible: 'Uncollectible', discarded: 'Discarded',
}
const day = (value: string) => dateLabel(value, { month: 'short', day: 'numeric', year: 'numeric' })

/** Stripe invoice for one done visit: preview first, then one click sends it. Never charges anyone. */
export default function VisitInvoice({ bookingId, invoices, canInvoice, card = null, charges = [] }: {
  bookingId: string; invoices: InvoiceRow[]; canInvoice: boolean
  card?: { brand: string | null; last4: string | null } | null; charges?: ChargeRow[]
}) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [preview, setPreview] = useState<InvoicePreview | null>(null)
  const [charge, setCharge] = useState<ChargePreview | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const operation = useRef<string | null>(null)
  const active = invoices.find(invoice => invoice.status === 'sending' || invoice.status === 'open')
  const charging = charges.find(row => row.status === 'charging' || row.status === 'processing')

  function act(work: () => Promise<{ success: boolean; error?: string } | { error: string } | { preview: InvoicePreview } | { preview: ChargePreview }>, done?: string) {
    setError('')
    setMessage('')
    start(async () => {
      try {
        const result = await work()
        if ('preview' in result) { if ('card' in result.preview) setCharge(result.preview); else setPreview(result.preview); return }
        if ('error' in result && result.error) { setError(result.error); return }
        if (done) setMessage(done)
        router.refresh()
      } catch {
        setError('The request did not finish. Try again; a repeated Send will not send twice.')
      }
    })
  }

  function openPreview() {
    operation.current = uuid()
    setPreview(null)
    act(() => previewVisitInvoice(bookingId))
  }

  function send() {
    if (!preview || !operation.current) return
    const previewed = preview
    const operationId = operation.current
    act(async () => {
      const result = await sendPreviewedInvoice(previewed, operationId)
      if (result.success) { setPreview(null); operation.current = null }
      return result
    }, `Invoice sent to ${previewed.email}.`)
  }

  function openCharge() {
    operation.current = uuid()
    setCharge(null)
    act(() => previewCardCharge(bookingId))
  }

  function chargeCard() {
    if (!charge || !operation.current) return
    const previewed = charge
    const operationId = operation.current
    act(async () => {
      const result = await chargePreviewedCard(previewed, operationId)
      if (result.success) { setCharge(null); operation.current = null }
      return result
    }, `Charged ${formatMoney(previewed.amount)} to ${cardLabel(previewed.card)}.`)
  }

  return <div className="visit-invoice">
    {charges.length > 0 && <ul className="work-visit-records">{charges.map(row => <li key={row.id}>
      <span>Card charge · {CHARGE_STATUS[row.status] ?? row.status}{row.status === 'failed' && row.failure ? `: ${row.failure}` : ''} · {day(row.created_at.slice(0, 10))}</span>
      <strong>{formatMoney(row.amount)}</strong>
    </li>)}</ul>}
    {invoices.length > 0 && <ul className="work-visit-records">{invoices.map(invoice => <li key={invoice.id}>
      <span>
        Stripe invoice{invoice.number ? ` ${invoice.number}` : ''} · {STATUS[invoice.status] ?? invoice.status}
        {invoice.status === 'open' && ` · due ${day(invoice.due_on)}`} · {invoice.email}
        {invoice.status === 'paid' && invoice.paid_off_stripe != null && ' · marked paid in Stripe, record the payment by hand'}
        {invoice.hosted_url && <> · <a href={invoice.hosted_url} target="_blank" rel="noopener noreferrer">View</a></>}
      </span>
      <strong>{formatMoney(invoice.amount)}</strong>
    </li>)}</ul>}

    <div className="work-visit-actions">
      {active?.status === 'open' && <>
        <button type="button" className="crm-button" disabled={busy} onClick={() => act(() => refreshVisitInvoice(active.id), 'Status checked with Stripe.')}>Check Stripe status</button>
        <button type="button" className="crm-button" disabled={busy} onClick={() => {
          if (window.confirm('Void this invoice? The customer will no longer be able to pay it. Stripe does not email them about it.')) act(() => voidVisitInvoice(active.id), 'Invoice voided.')
        }}>Void invoice</button>
      </>}
      {active?.status === 'sending' && <>
        <button type="button" className="crm-button" disabled={busy} onClick={() => act(() => refreshVisitInvoice(active.id), 'Status checked with Stripe.')}>Check Stripe status</button>
        <button type="button" className="crm-button" disabled={busy} onClick={() => act(() => discardUnsentInvoice(active.id), 'Unsent invoice discarded.')}>Discard unsent invoice</button>
      </>}
      {charging && <button type="button" className="crm-button" disabled={busy} onClick={() => act(() => refreshCardCharge(charging.id), 'Charge checked with Stripe.')}>Check card charge</button>}
      {!active && !charging && canInvoice && card && !preview && !charge && <button type="button" className="crm-button" disabled={busy} onClick={openCharge}>
        Charge saved card ({cardLabel(card)})</button>}
      {!active && !charging && canInvoice && !preview && !charge && <button type="button" className="crm-button" disabled={busy} onClick={openPreview}>
        {busy ? 'Preparing…' : 'Invoice with Stripe'}</button>}
    </div>

    {preview && <div className="visit-invoice-preview" role="group" aria-label="Invoice preview">
      <h3>Invoice preview</h3>
      <p>To <strong>{preview.name}</strong> · {preview.email}</p>
      <ul className="work-visit-records">
        {preview.lines.map((line, i) => <li key={i}><span>{line.description}</span><strong>{formatMoney(line.cents / 100)}</strong></li>)}
        <li><span><strong>Amount due</strong> · due {day(preview.dueOn)}</span><strong>{formatMoney(preview.amount)}</strong></li>
      </ul>
      <p className="crm-muted">Stripe emails this invoice with a Pay button. Nothing is sent or charged until you click Send.</p>
      <div className="work-visit-actions">
        <button type="button" className="crm-button crm-button-primary" disabled={busy} onClick={send}>
          {busy ? 'Sending…' : `Send invoice to ${preview.email}`}</button>
        <button type="button" className="crm-button" disabled={busy} onClick={() => { setPreview(null); operation.current = null; setError('') }}>Cancel</button>
      </div>
    </div>}
    {charge && <div className="visit-invoice-preview" role="group" aria-label="Card charge preview">
      <h3>Charge saved card</h3>
      <p>{charge.name} · <strong>{cardLabel(charge.card)}</strong> (expires {charge.card.exp_month}/{String(charge.card.exp_year ?? '').slice(-2)})</p>
      <ul className="work-visit-records">
        {charge.lines.map((line, i) => <li key={i}><span>{line.description}</span><strong>{formatMoney(line.cents / 100)}</strong></li>)}
        <li><span><strong>Charge now</strong></span><strong>{formatMoney(charge.amount)}</strong></li>
      </ul>
      <p className="crm-muted">Stripe emails a receipt to {charge.email}. Nothing is charged until you click Charge.</p>
      <div className="work-visit-actions">
        <button type="button" className="crm-button crm-button-primary" disabled={busy} onClick={chargeCard}>
          {busy ? 'Charging…' : `Charge ${formatMoney(charge.amount)} to ${cardLabel(charge.card)}`}</button>
        <button type="button" className="crm-button" disabled={busy} onClick={() => { setCharge(null); operation.current = null; setError('') }}>Cancel</button>
      </div>
    </div>}
    {message && <p className="crm-muted" role="status">{message}</p>}
    {error && <p className="work-visit-error" role="alert">{error}</p>}
  </div>
}
