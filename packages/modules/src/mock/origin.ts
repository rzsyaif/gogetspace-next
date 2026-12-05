/**
 * MOCK: where website visitors came from, in the same proportions as the website's Analytics, so the CRM and
 * Appointments agree with GoGetSpace › Analytics. Replace with the origin the booking page or form records.
 */
import type { Channel, WebsiteOrigin } from "../origin"

/** weights match GoGetSpace's "Where bookings come from" (plus a few from ads) */
const WEIGHTED: [Channel, number][] = [
  ["google-search", 40],
  ["google-maps", 25],
  ["direct", 14],
  ["instagram", 9],
  ["meta-ads", 7],
  ["whatsapp", 5],
]

const BOOKING_BUTTONS: [string, string][] = [
  ["Book an appointment", "Homepage"],
  ["Book an appointment", "Contact and Locations"],
  ["Book a check-up", "Services and Prices"],
]

const hash = (s: string) => {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

const pick = (h: number): Channel => {
  let n = h % 100
  for (const [c, w] of WEIGHTED) if ((n -= w) < 0) return c
  return "direct"
}

/** a booking made on the website: through which channel, from which button */
export function bookingOrigin(seed: string): WebsiteOrigin {
  const h = hash(seed)
  const channel = pick(h)
  const [button, page] = BOOKING_BUTTONS[(h >>> 8) % BOOKING_BUTTONS.length]
  return { channel, page, button, campaign: channel === "meta-ads" ? "Check-up November" : undefined }
}

/** about 6 in 10 bookings are made online; the rest the practice added (phone, walk-in). Pending ones are always online. */
export const isOnline = (seed: string, pending: boolean) => pending || hash(`${seed}online`) % 10 < 6

export const origin = (channel: Channel, button: string, page: string, campaign?: string): WebsiteOrigin => ({ channel, button, page, campaign })
