"use client"

import { useState } from "react"
import { Alert, Badge, Button, Chip, Dialog, DialogContent, RadioCard, Select, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@gogetspace/baseplate"
import { OUTCOMES, buttonsFor, outcome, suggestGoals, type Outcome, type SiteAnalytics, type SiteButton } from "@/lib/account/analytics"
import type { Site } from "@/lib/account/data"
import { PanelHeader } from "./panel"

const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`)

/**
 * The first step after publishing: the owner says what they want more of (prefilled from the brief), and we say
 * in one line which buttons will count. The tracking table is there for anyone who wants to check it.
 */
export function GoalStep({ site, current, onDone, onCancel }: { site: Site; current?: SiteAnalytics; onDone: (v: Omit<SiteAnalytics, "connected">) => void; onCancel?: () => void }) {
  const suggested = suggestGoals(site)
  const [main, setMain] = useState<Outcome>(current?.main ?? suggested.main)
  const [extra, setExtra] = useState<Outcome[]>(current?.extra ?? suggested.extra)
  const [overrides, setOverrides] = useState<Record<string, Outcome | null>>(current?.overrides ?? {})
  const [details, setDetails] = useState(false)

  const buttons = buttonsFor(site.id).map((b) => ({ ...b, counts: b.id in overrides ? overrides[b.id] : b.counts }))
  const tracked = [main, ...extra.filter((e) => e !== main)]
  const counted = tracked.map((g) => ({ g, n: buttons.filter((b) => b.counts === g).length })).filter((x) => x.n > 0)
  const mainCount = buttons.filter((b) => b.counts === main).length

  return (
    <div className="flex flex-col gap-6">
      <PanelHeader title="Analytics" description={site.name} />

      <section className="flex max-w-2xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="type-h4 text-fg-primary">What do you want more of from your website?</h2>
          <p className="type-body-md text-fg-secondary">
            {current ? "Your dashboard is built around this. Change it any time." : `We picked one from what you told us when you made ${site.name}. Change it if it's not right.`}
          </p>
        </div>

        <div role="radiogroup" aria-label="Main goal" className="grid gap-2 sm:grid-cols-2">
          {OUTCOMES.map((o) => (
            <RadioCard
              key={o.id}
              name="goal"
              checked={main === o.id}
              onChange={() => {
                setMain(o.id)
                setExtra((x) => x.filter((e) => e !== o.id))
              }}
              title={
                <span className="flex items-center gap-2">
                  {o.label}
                  {o.id === suggested.main && !current && (
                    <Badge tone="brand" dot={false}>
                      Suggested
                    </Badge>
                  )}
                </span>
              }
              description={o.hint}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="type-label-md text-fg-primary">Also keep an eye on</h3>
          <div className="flex flex-wrap gap-2">
            {OUTCOMES.filter((o) => o.id !== main).map((o) => (
              <Chip key={o.id} selected={extra.includes(o.id)} onClick={() => setExtra((x) => (x.includes(o.id) ? x.filter((e) => e !== o.id) : [...x, o.id]))}>
                {o.label}
              </Chip>
            ))}
          </div>
        </div>

        {mainCount === 0 ? (
          <Alert tone="warning" size="sm" title={`Your site has no button for ${outcome(main).noun} yet`}>
            Ask the agent to add one, or pick a button below that should count.
          </Alert>
        ) : null}

        <div className="flex flex-col gap-1 rounded-md bg-subtle px-4 py-3">
          <p className="type-body-md text-fg-primary">
            We&apos;ll count {list(counted.map(({ g, n }) => `${n} ${n === 1 ? "button" : "buttons"} as ${outcome(g).noun}`))}.
          </p>
          <Button variant="link" size="sm" className="self-start" onClick={() => setDetails(true)}>
            See which buttons
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onDone({ main, extra: extra.filter((e) => e !== main), overrides })}>{current ? "Save goal" : "Build my dashboard"}</Button>
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Keep the current goal
            </Button>
          )}
        </div>
      </section>

      <ButtonsDialog
        open={details}
        onOpenChange={setDetails}
        buttons={buttons}
        tracked={tracked}
        onChange={(id, g) => setOverrides((o) => ({ ...o, [id]: g }))}
      />
    </div>
  )
}

const NOT_COUNTED = "none"

/** every button and form we found, and what it counts as; the owner can move one or stop counting it */
function ButtonsDialog({
  open,
  onOpenChange,
  buttons,
  tracked,
  onChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  buttons: SiteButton[]
  tracked: Outcome[]
  onChange: (id: string, g: Outcome | null) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[640px]"
        title="Buttons we count"
        description="We looked through your pages for buttons and forms. Move one if it belongs to another goal."
        footer={<Button onClick={() => onOpenChange(false)}>Done</Button>}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Button</TableHeaderCell>
              <TableHeaderCell>Counts as</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {buttons.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <span className="flex flex-col">
                    <span className="type-label-md text-fg-primary">{b.label}</span>
                    <span className="type-caption text-fg-tertiary">{b.where}</span>
                  </span>
                </TableCell>
                <TableCell className="w-56">
                  <Select
                    ariaLabel={`${b.label} counts as`}
                    value={b.counts && tracked.includes(b.counts) ? b.counts : NOT_COUNTED}
                    onValueChange={(v) => onChange(b.id, v === NOT_COUNTED ? null : (v as Outcome))}
                    options={[...tracked.map((g) => ({ value: g, label: outcome(g).label })), { value: NOT_COUNTED, label: "Not counted" }]}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  )
}
