"use client"

import { ArrowUpRight } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@gogetspace/baseplate"
import { CHANNELS, daysBetween, formatMoney, stageOf, type Channel, type CrmData } from "@gogetspace/modules"
import { analyticsHref } from "@/lib/links"
import { useCrm } from "./crm-store"
import { Section } from "./bits"

const DAYS = 90

interface Row {
  channel: Channel
  campaigns: Set<string>
  enquiries: number
  open: number
  won: number
  value: number
}

/** website enquiries of the last 90 days, by the channel that brought them, with what they turned into */
export function websiteByChannel(d: CrmData, now: Date) {
  const rows = new Map<Channel, Row>()
  for (const e of d.enquiries) {
    if (!e.origin) continue
    const client = d.clients.find((c) => c.id === e.clientId)
    if (!client || daysBetween(new Date(client.createdAt), now) > DAYS) continue
    const r = rows.get(e.origin.channel) ?? { channel: e.origin.channel, campaigns: new Set(), enquiries: 0, open: 0, won: 0, value: 0 }
    r.enquiries++
    if (e.origin.campaign) r.campaigns.add(e.origin.campaign)
    const kind = stageOf(d, e.stageId)?.kind
    if (kind === "open") r.open++
    if (kind === "won") {
      r.won++
      r.value += e.value ?? 0
    }
    rows.set(e.origin.channel, r)
  }
  return [...rows.values()].sort((a, b) => b.value - a.value || b.enquiries - a.enquiries)
}

/**
 * CRM home › From your website: which channels bring enquiries, and which of them go ahead. The website's
 * Analytics stops at "sent an enquiry"; this is the rest of the story, in money.
 */
export function FromWebsite() {
  const { project, data, now, currency } = useCrm()
  if (!data || !data.settings.auto.website) return null
  const rows = websiteByChannel(data, now)
  const wonName = data.settings.stages.find((s) => s.kind === "won")?.name ?? "Won"
  const total = rows.reduce((n, r) => n + r.enquiries, 0)
  const won = rows.reduce((n, r) => n + r.won, 0)
  const value = rows.reduce((n, r) => n + r.value, 0)
  const best = rows.find((r) => r.value > 0)
  const label = (c: Channel) => CHANNELS.find((x) => x.id === c)?.label ?? c

  return (
    <Section
      title="From your website"
      action={
        <a
          href={analyticsHref(project.id)}
          className="flex items-center gap-1 rounded-sm type-label-md text-fg-link hover:underline focus-visible:outline-none focus-visible:focus-ring"
        >
          Website analytics <ArrowUpRight aria-hidden className="size-4" />
        </a>
      }
    >
      {total === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong px-4 py-6 text-center type-body-sm text-fg-tertiary">
          Enquiries from your website show here, with where each person found you.
        </p>
      ) : (
        <>
          <dl className="mb-1 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-8">
            {[
              { label: "Enquiries", value: String(total), sub: `last ${DAYS} days` },
              { label: wonName, value: formatMoney(value, currency), sub: `${won} ${won === 1 ? "client" : "clients"}` },
              ...(best ? [{ label: "Brings the most", value: label(best.channel), sub: formatMoney(best.value, currency) }] : []),
            ].map((it) => (
              <div key={it.label} className="flex min-w-0 flex-col">
                <dt className="type-caption text-fg-tertiary">{it.label}</dt>
                <dd className="flex items-baseline gap-1.5">
                  <span className="truncate type-label-lg text-fg-primary tabular-nums">{it.value}</span>
                  <span className="shrink-0 type-caption text-fg-tertiary">{it.sub}</span>
                </dd>
              </div>
            ))}
          </dl>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Found you through</TableHeaderCell>
                <TableHeaderCell align="right">Enquiries</TableHeaderCell>
                <TableHeaderCell align="right" className="max-sm:hidden">
                  Still open
                </TableHeaderCell>
                <TableHeaderCell align="right">{wonName}</TableHeaderCell>
                <TableHeaderCell align="right">Value</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.channel}>
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="type-label-md text-fg-primary">{label(r.channel)}</span>
                      {r.campaigns.size > 0 && <span className="type-caption text-fg-tertiary">{[...r.campaigns].join(", ")}</span>}
                    </span>
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {r.enquiries}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums text-fg-secondary max-sm:hidden">
                    {r.open}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {r.won}
                  </TableCell>
                  <TableCell align="right" className="tabular-nums">
                    {r.value ? formatMoney(r.value, currency) : "–"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </Section>
  )
}
