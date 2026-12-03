'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { SavedCard, SetupLink } from '@/lib/saved-card'
import { cardLabel } from '@/lib/crm-jobs'
import { uuid } from '@/lib/uuid'
import { prepareCardLink, removeCustomerCard, revokeCardLink, sendCardLinkEmail, type CardLinkPreview } from '../../card-actions'

const day = (value: string) => new Date(value).toLocaleDateString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric' })

/** Card on file: make a save-card link, preview and send it, or remove the card. Charging happens on a done visit. */
export default function SavedCardPanel({ customerId, phone, card, link }: {
  customerId: string; phone: string | null
  card: Pick<SavedCard, 'id' | 'brand' | 'last4' | 'exp_month' | 'exp_year' | 'saved_at'> | null
  link: Pick<SetupLink, 'id' | 'emailed_to' | 'emailed_at'> | null
}) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [preview, setPreview] = useState<CardLinkPreview | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const operation = useRef<string | null>(null)

  function act(work: () => Promise<{ success?: boolean; error?: string; preview?: CardLinkPreview }>, done?: string, after?: () => void) {
    setError('')
    setMessage('')
    start(async () => {
      try {
        const result = await work()
        if (result.preview) { setPreview(result.preview); return }
        if (result.error) { setError(result.error); return }
        after?.()
        if (done) setMessage(done)
        router.refresh()
      } catch {
        setError('The request did not finish. Try again; a repeated Send will not email twice.')
      }
    })
  }

  return <section className="crm-panel saved-card-panel" aria-label="Card on file">
    <h2>Card on file</h2>
    {card ? <p><strong>{cardLabel(card)}</strong> · expires {card.exp_month}/{String(card.exp_year ?? '').slice(-2)} · saved {day(card.saved_at)}</p>
      : <p className="crm-muted">No card saved. Send the customer a link to save one; it’s charged only when you click Charge on a done visit.</p>}
    {link?.emailed_at && <p className="crm-muted">Save-card link emailed to {link.emailed_to} on {day(link.emailed_at)}.</p>}
    <div className="work-visit-actions">
      {!preview && <button type="button" className="crm-button" disabled={busy} onClick={() => {
        operation.current = uuid()
        act(() => prepareCardLink(customerId))
      }}>{card ? 'Send link for a new card' : 'Save-card link'}</button>}
      {card && <button type="button" className="crm-button" disabled={busy} onClick={() => {
        if (window.confirm(`Remove ${cardLabel(card)}? It can't be charged again unless the customer saves it again.`)) {
          act(() => removeCustomerCard(customerId, card.id), 'Card removed.')
        }
      }}>Remove card</button>}
    </div>

    {preview && <div className="visit-invoice-preview" role="group" aria-label="Save-card link">
      <h3>Save-card link</h3>
      <p className="saved-card-url"><code>{preview.url}</code></p>
      <div className="work-visit-actions">
        <button type="button" className="crm-button" onClick={() => {
          navigator.clipboard?.writeText(preview.url).then(() => setMessage('Link copied.'), () => setError('Copy failed; select the link instead.'))
        }}>Copy link</button>
        {phone && <a className="crm-button" href={`sms:${phone}&body=${encodeURIComponent(`Here's a secure link to save a card for your QuietGreen lawn visits: ${preview.url}`)}`}>Text link</a>}
      </div>
      {preview.to ? <>
        <p>Email from hello@quietgreen.co to <strong>{preview.to}</strong></p>
        <p><strong>{preview.subject}</strong></p>
        <pre className="saved-card-email">{preview.text}</pre>
        <p className="crm-muted">Nothing is emailed until you click Send.</p>
      </> : <p className="crm-muted">No email on this customer; copy or text the link.</p>}
      <div className="work-visit-actions">
        {preview.to && <button type="button" className="crm-button crm-button-primary" disabled={busy}
          onClick={() => act(() => sendCardLinkEmail(customerId, preview, operation.current!), `Link emailed to ${preview.to}.`, () => setPreview(null))}>
          {busy ? 'Sending…' : `Send email to ${preview.to}`}</button>}
        <button type="button" className="crm-button" disabled={busy} onClick={() => {
          if (window.confirm('Turn off this link? The customer can no longer use it.')) act(() => revokeCardLink(customerId, preview.linkId), 'Link turned off.', () => setPreview(null))
        }}>Turn off link</button>
        <button type="button" className="crm-button" disabled={busy} onClick={() => { setPreview(null); setError('') }}>Close</button>
      </div>
    </div>}
    {message && <p className="crm-muted" role="status">{message}</p>}
    {error && <p className="work-visit-error" role="alert">{error}</p>}
  </section>
}
