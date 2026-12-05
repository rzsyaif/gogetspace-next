import type { Site } from "./data"

/**
 * Analytics built from the owner's goal. The owner never picks metrics: they say what they want more of, and a
 * fixed recipe per goal decides the headline number, the funnel, the supporting numbers and which buttons count.
 */

export type Outcome = "bookings" | "enquiries" | "calls" | "quotes" | "visits"

export interface OutcomeDef {
  id: Outcome
  /** answers "What do you want more of from your website?" */
  label: string
  hint: string
  /** plural noun for the headline and section titles */
  noun: string
  /** one of them, for "Cost per …" */
  one: string
  /** what one visitor did, for "Visitors who …" */
  did: string
}

export const OUTCOMES: OutcomeDef[] = [
  { id: "bookings", label: "Bookings", hint: "People pick a time and book", noun: "bookings", one: "booking", did: "booked" },
  { id: "enquiries", label: "Enquiries", hint: "People send you a message or fill in a form", noun: "enquiries", one: "enquiry", did: "got in touch" },
  { id: "calls", label: "Calls and WhatsApp chats", hint: "People tap to call or chat", noun: "calls and chats", one: "call or chat", did: "called or chatted" },
  { id: "quotes", label: "Quote requests", hint: "People ask what something will cost", noun: "quote requests", one: "quote request", did: "asked for a quote" },
  { id: "visits", label: "People visiting in person", hint: "People look up how to get to you", noun: "direction requests", one: "direction request", did: "asked for directions" },
]

export const outcome = (id: Outcome) => OUTCOMES.find((o) => o.id === id)!

/** a button or form the site already has, and the goal it counts towards (null: not counted) */
export interface SiteButton {
  id: string
  label: string
  where: string
  counts: Outcome | null
}

const BUTTONS: Record<string, SiteButton[]> = {
  "bakti-analisa": [
    { id: "b1", label: "Book a test", where: "Header, on every page", counts: "bookings" },
    { id: "b2", label: "Book this package", where: "Tests & Packages", counts: "bookings" },
    { id: "b3", label: "Book a home visit", where: "Services", counts: "bookings" },
    { id: "b4", label: "WhatsApp us", where: "Floating button, on every page", counts: "calls" },
    { id: "b5", label: "Call the lab", where: "Locations & Contact", counts: "calls" },
    { id: "b6", label: "Get directions", where: "Locations & Contact", counts: "visits" },
    { id: "b7", label: "Enquiry form", where: "Locations & Contact", counts: "enquiries" },
    { id: "b8", label: "Ask about company check-ups", where: "Services", counts: "quotes" },
  ],
  "rahma-dental": [
    { id: "b1", label: "Book an appointment", where: "Header, on every page", counts: "bookings" },
    { id: "b2", label: "Book a check-up", where: "Services and Prices", counts: "bookings" },
    { id: "b3", label: "WhatsApp us", where: "Floating button, on every page", counts: "calls" },
    { id: "b4", label: "Call the clinic", where: "Contact and Locations", counts: "calls" },
    { id: "b5", label: "Get directions", where: "Contact and Locations", counts: "visits" },
    { id: "b6", label: "Ask about braces", where: "Services and Prices", counts: "enquiries" },
    { id: "b7", label: "Contact form", where: "Contact and Locations", counts: "enquiries" },
  ],
}

const GENERIC_BUTTONS: SiteButton[] = [
  { id: "b1", label: "Book an appointment", where: "Header, on every page", counts: "bookings" },
  { id: "b2", label: "Contact form", where: "Contact", counts: "enquiries" },
  { id: "b3", label: "WhatsApp us", where: "Floating button, on every page", counts: "calls" },
  { id: "b4", label: "Get directions", where: "Contact", counts: "visits" },
]

/** the buttons the AI found on the site, with the goal it suggests for each */
export const buttonsFor = (siteId: string) => BUTTONS[siteId] ?? GENERIC_BUTTONS

/** a first guess from the brief and the site's modules, so the owner only has to confirm */
export function suggestGoals(site: Site): { main: Outcome; extra: Outcome[] } {
  const p = site.prompt.toLowerCase()
  const mods = site.modules?.map((m) => m.id) ?? []
  const main: Outcome =
    mods.includes("appointments") || mods.includes("consultations") || /book|clinic|dental|laborator|salon|spa/.test(p) ? "bookings" : /quote|contractor|renovat/.test(p) ? "quotes" : "enquiries"
  return { main, extra: ["calls"] }
}

/** a step of the funnel; `needs` names the module that measures it, missing when the site doesn't have it */
export interface FunnelStep {
  label: string
  /** share of visitors who reach this step */
  share: number
  needs?: { module: string; name: string; why: string }
}

export interface Recipe {
  steps: FunnelStep[]
  /** share of visitors who complete the goal, as far as the site can measure it */
  rate: number
  /** a limit worth saying out loud, so the number isn't over-read */
  note?: string
  /** when the goal itself can't be measured yet: what the headline counts instead */
  stands?: { label: string; did: string; noun: string; one: string }
}

export function recipeFor(goal: Outcome, modules: string[]): Recipe {
  const has = (m: string) => modules.includes(m)
  switch (goal) {
    case "bookings": {
      const booked = has("appointments") || has("consultations")
      return {
        steps: [
          { label: "Visited your site", share: 1 },
          { label: "Saw a booking button", share: 0.71 },
          { label: "Tapped a booking button", share: 0.052 },
          { label: "Booked a time", share: 0.034, needs: booked ? undefined : { module: "appointments", name: "Appointments", why: "Add Appointments to see who actually booked, not only who tapped." } },
        ],
        rate: booked ? 0.034 : 0.052,
        note: booked ? undefined : "Counting taps on booking buttons until Appointments is added.",
        stands: booked ? undefined : { label: "Booking button taps", did: "tapped a booking button", noun: "booking taps", one: "booking tap" },
      }
    }
    case "enquiries":
      return {
        steps: [
          { label: "Visited your site", share: 1 },
          { label: "Opened a form", share: 0.09 },
          { label: "Sent an enquiry", share: 0.031 },
          { label: "Became a customer", share: 0.012, needs: has("crm") ? undefined : { module: "crm", name: "CRM", why: "Add CRM to see which enquiries became customers." } },
        ],
        rate: 0.031,
      }
    case "calls":
      return {
        steps: [
          { label: "Visited your site", share: 1 },
          { label: "Tapped call or WhatsApp", share: 0.07 },
        ],
        rate: 0.07,
        note: "We count taps. Whether the call was answered happens on your phone.",
      }
    case "quotes":
      return {
        steps: [
          { label: "Visited your site", share: 1 },
          { label: "Opened a quote request", share: 0.018 },
          { label: "Sent the request", share: 0.006 },
          { label: "Accepted the quote", share: 0.003, needs: has("estimates") ? undefined : { module: "estimates", name: "Estimates", why: "Add Estimates to see which quotes were accepted." } },
        ],
        rate: 0.006,
      }
    case "visits":
      return {
        steps: [
          { label: "Visited your site", share: 1 },
          { label: "Looked at your address", share: 0.19 },
          { label: "Asked for directions", share: 0.041 },
        ],
        rate: 0.041,
        note: "Connect Google Business Profile to add direction requests from Google Maps.",
      }
  }
}

/** sources weighted by how well each converts, so "where bookings come from" differs from "where visitors come from" */
export const GOAL_SOURCES = [
  { source: "Google search", share: 0.44 },
  { source: "Google Maps", share: 0.27 },
  { source: "Direct", share: 0.15 },
  { source: "Instagram", share: 0.09 },
  { source: "WhatsApp shares", share: 0.05 },
]

/* ---------------- tools to connect ---------------- */

export interface Tool {
  id: string
  name: string
  /** what it adds, in the owner's words */
  what: string
  group: "analytics" | "marketing"
  /** who the owner signs in with */
  signIn: "Google" | "Facebook" | "TikTok" | "Plausible"
  /** accounts to pick from after signing in */
  accounts: (site: Site) => string[]
  /** sets cookies, so visitors are asked first */
  cookies: boolean
  /** adds ad spend to the dashboard */
  ads?: boolean
}

export const TOOLS: Tool[] = [
  { id: "google-analytics", name: "Google Analytics", what: "Keep a copy of your numbers in Google's own reports.", group: "analytics", signIn: "Google", accounts: (s) => [`${s.name} (new property)`, "Use an existing property"], cookies: true },
  { id: "google-tag-manager", name: "Google Tag Manager", what: "For a marketer or agency who manages your tracking for you.", group: "analytics", signIn: "Google", accounts: (s) => [`${s.name} (new container)`, "Use an existing container"], cookies: true },
  { id: "plausible", name: "Plausible", what: "Simple, privacy-friendly analytics that doesn't use cookies.", group: "analytics", signIn: "Plausible", accounts: (s) => [s.domain?.name ?? s.freeDomain], cookies: false },
  { id: "meta-ads", name: "Meta Ads", what: "See which Facebook and Instagram ads bring you customers.", group: "marketing", signIn: "Facebook", accounts: (s) => [`${s.name} ad account`, "Another ad account"], cookies: true, ads: true },
  { id: "google-ads", name: "Google Ads", what: "See which search ads bring you customers, and what each one costs.", group: "marketing", signIn: "Google", accounts: (s) => [`${s.name} (Google Ads)`, "Another Google Ads account"], cookies: true, ads: true },
  { id: "google-search-console", name: "Search Console", what: "See what people search on Google before they find you.", group: "marketing", signIn: "Google", accounts: (s) => [s.domain?.name ?? s.freeDomain], cookies: false },
  { id: "google-business-profile", name: "Google Business Profile", what: "Add calls and direction requests from Google Maps.", group: "marketing", signIn: "Google", accounts: (s) => [s.name], cookies: false },
  { id: "tiktok", name: "TikTok Ads", what: "See which TikTok ads bring you customers.", group: "marketing", signIn: "TikTok", accounts: (s) => [`${s.name} ad account`], cookies: true, ads: true },
]

export const toolById = (id: string) => TOOLS.find((t) => t.id === id)!

/** what the owner told us, per website */
export interface SiteAnalytics {
  main: Outcome
  extra: Outcome[]
  /** buttons the owner moved to another goal (or to null: don't count) */
  overrides: Record<string, Outcome | null>
  /** connected tools: id → the account picked */
  connected: Record<string, string>
}
