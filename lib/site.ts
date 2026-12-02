// lib-ok: Canonical site facts and the JSON-LD helper are shared by every public page's metadata and structured data.
export const SITE_URL = 'https://quietgreen.co'
// The registered business name; keep it identical to the Google Business Profile.
export const BUSINESS_NAME = 'QuietGreen Electric Lawn Care'
export const BUSINESS_ID = `${SITE_URL}/#business`
export const GOOGLE_MAPS_URL = 'https://www.google.com/maps?cid=10749444056015936389'

// JSON.stringify doesn't escape `<`, so a stray "</script>" in content could break out of the tag.
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') }
}
