import type { Metadata } from 'next'
import '../../quote/[token]/quote.css'

export const metadata: Metadata = { title: 'Your card with QuietGreen', robots: { index: false, follow: false } }

const STATES: Record<string, [string, string]> = {
  saved: ['Your card is saved', 'Thank you! We’ll charge it only for completed lawn visits, and you’ll get a receipt each time. Email hello@quietgreen.co anytime to remove it.'],
  canceled: ['No card was saved', 'You can open the same link again whenever you’re ready.'],
  invalid: ['This link isn’t available', 'It may have been replaced by a newer link. Email hello@quietgreen.co and we’ll send you a new one.'],
  unavailable: ['Something went wrong', 'Nothing was saved or charged. Please try the link again in a few minutes, or email hello@quietgreen.co.'],
}

export default async function CardDone({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const [title, text] = STATES[(await searchParams).state ?? ''] ?? STATES.invalid
  return <main className="qb-page"><div className="qb-wrap">
    <p className="qb-brand">QuietGreen</p>
    <h1>{title}</h1>
    <p className="qb-sub">{text}</p>
  </div></main>
}
