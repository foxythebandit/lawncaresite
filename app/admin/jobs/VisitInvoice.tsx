'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Tables } from '@/supabase/database.types'
import type { InvoicePreview } from '@/lib/visit-invoice'
import { dateLabel } from '@/lib/calendar-view'
import { formatMoney } from '@/lib/crm-jobs'
import { uuid } from '@/lib/uuid'
import { discardUnsentInvoice, previewVisitInvoice, refreshVisitInvoice, sendPreviewedInvoice, voidVisitInvoice } from '../invoice-actions'

export type InvoiceRow = Pick<Tables<'visit_invoices'>, 'id' | 'status' | 'amount' | 'email' | 'due_on' | 'number' | 'hosted_url' | 'sent_at' | 'paid_off_stripe' | 'created_at'>

const STATUS: Record<string, string> = {
  sending: 'Not sent yet', open: 'Sent · unpaid', paid: 'Paid', void: 'Void', uncollectible: 'Uncollectible', discarded: 'Discarded',
}
const day = (value: string) => dateLabel(value, { month: 'short', day: 'numeric', year: 'numeric' })

/** Stripe invoice for one done visit: preview first, then one click sends it. Never charges anyone. */
export default function VisitInvoice({ bookingId, invoices, canInvoice }: { bookingId: string; invoices: InvoiceRow[]; canInvoice: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [preview, setPreview] = useState<InvoicePreview | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const operation = useRef<string | null>(null)
  const active = invoices.find(invoice => invoice.status === 'sending' || invoice.status === 'open')

  function act(work: () => Promise<{ success: boolean; error?: string } | { error: string } | { preview: InvoicePreview }>, done?: string) {
    setError('')
    setMessage('')
    start(async () => {
      try {
        const result = await work()
        if ('preview' in result) { setPreview(result.preview); return }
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

  return <div className="visit-invoice">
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
      {!active && canInvoice && !preview && <button type="button" className="crm-button" disabled={busy} onClick={openPreview}>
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
    {message && <p className="crm-muted" role="status">{message}</p>}
    {error && <p className="work-visit-error" role="alert">{error}</p>}
  </div>
}
