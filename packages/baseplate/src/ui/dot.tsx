import { Fragment, type ReactNode } from "react"
import { cn } from "../cn"

/**
 * The separator between the bits of a line ("Check-up · 30 min"): a small circle drawn in the text's colour, 8px
 * square. Use it (or `dotted`) instead of typing a "·", which sits at different heights in different fonts.
 */
export function Dot({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="8" height="8" viewBox="0 0 8 8" className={cn("mx-1.5 inline-block shrink-0 align-middle opacity-60", className)}>
      <circle cx="4" cy="4" r="2" fill="currentColor" />
    </svg>
  )
}

/**
 * The text after a separator starts with a capital: "Confirmed · email sent" shows as "Confirmed", a dot, "Email
 * sent". Leaves alone what shouldn't change: numbers, emails, web addresses and names like "iPhone".
 */
export function capFirst<T>(v: T): T {
  if (typeof v !== "string") return v
  const lead = v.match(/^\s*/)![0]
  const rest = v.slice(lead.length)
  if (!/^[a-z]/.test(rest) || /^\S*[@.:/]\S/.test(rest) || /^[a-z]+[A-Z]/.test(rest)) return v
  return (lead + rest[0].toUpperCase() + rest.slice(1)) as T
}

/**
 * A line with "·" separators, drawn with `Dot`s: `dotted("Check-up · 30 min")`. Each bit after a dot starts with a
 * capital (see `capFirst`). Anything that isn't a string, or has no "·", comes back unchanged.
 */
export function dotted(text: ReactNode): ReactNode {
  if (typeof text !== "string" || !text.includes("·")) return text
  return text.split(/[ \t]*·[ \t]*/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <Dot />}
      {i > 0 ? capFirst(part) : part}
    </Fragment>
  ))
}
