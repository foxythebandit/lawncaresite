import { adminDb } from '@/lib/supabase/admin'
import { completeCardCheckout, startCardCheckout } from '@/lib/saved-card'
import { invoiceStripe } from '@/lib/visit-invoice'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// The customer's save-card link. Opens Stripe Checkout in setup mode (saves a card, charges nothing);
// Stripe sends them back here with ?session_id=… and the card is saved on their CRM customer.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const url = new URL(request.url)
  const done = (state: string) => Response.redirect(new URL(`/card/done?state=${state}`, url.origin), 303)
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) return done('invalid')
  const stripe = invoiceStripe()
  if (typeof stripe === 'string') return done('unavailable')
  try {
    const sessionId = url.searchParams.get('session_id')
    if (sessionId) {
      const db = adminDb()
      const { data: link } = await db.from('card_setup_links').select('id').eq('token', token).maybeSingle().throwOnError()
      const session = link && /^cs_[A-Za-z0-9_]+$/.test(sessionId) ? await stripe.checkout.sessions.retrieve(sessionId) : null
      if (!link || session?.metadata?.crm_setup_link_id !== link.id) return done('invalid')
      return done((await completeCardCheckout(db, stripe, sessionId)) ? 'saved' : 'canceled')
    }
    const result = await startCardCheckout(adminDb(), stripe, token, url.origin)
    return 'url' in result ? Response.redirect(result.url, 303) : done(result.state)
  } catch {
    return done('unavailable')
  }
}
