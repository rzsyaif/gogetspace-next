/**
 * Where someone who enquired or booked on the website came from. The website's analytics (GoGetSpace › Analytics)
 * records the visit; the enquiry or booking carries it into Ariyes, so the CRM and Appointments can say which
 * channels and which buttons bring customers, and what they're worth.
 */

export type Channel = "google-search" | "google-maps" | "direct" | "instagram" | "whatsapp" | "meta-ads" | "google-ads"

/** labels match the website's Analytics ("Where bookings come from") */
export const CHANNELS: { id: Channel; label: string; ad?: boolean }[] = [
  { id: "google-search", label: "Google search" },
  { id: "google-maps", label: "Google Maps" },
  { id: "direct", label: "Direct" },
  { id: "instagram", label: "Instagram" },
  { id: "whatsapp", label: "WhatsApp shares" },
  { id: "meta-ads", label: "Meta Ads", ad: true },
  { id: "google-ads", label: "Google Ads", ad: true },
]

export const channelLabel = (c: Channel) => CHANNELS.find((x) => x.id === c)?.label ?? c

export interface WebsiteOrigin {
  channel: Channel
  /** the ad campaign, for ad channels */
  campaign?: string
  /** the page they were on */
  page: string
  /** the button or form they used, as the website's Analytics names it */
  button: string
}

/** "Google Maps", "Meta Ads (Invisalign November)" */
export const originChannel = (o: WebsiteOrigin) => (o.campaign ? `${channelLabel(o.channel)} (${o.campaign})` : channelLabel(o.channel))

/** "Book a check-up on Services and Prices" */
export const originButton = (o: WebsiteOrigin) => `${o.button} on ${o.page}`
