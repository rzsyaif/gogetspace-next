"use client"

import { useState } from "react"
import { AlarmClock, ArrowLeft, Building2, Inbox, KanbanSquare } from "lucide-react"
import { Button, Checkbox, RadioCard } from "@gogetspace/baseplate"
import { CUSTOMERS, STAGE_PRESETS, STAGE_PRESET_LABELS, type CrmStage } from "@gogetspace/modules"
import { keys, useShared } from "@/lib/shared"
import { useCrm } from "./crm-store"
import { StagesEditor } from "./settings"

type Preset = keyof typeof STAGE_PRESETS
const PRESETS = Object.keys(STAGE_PRESETS) as Preset[]

/** how long a decision usually takes, by kind of business: the example under each reminder option */
const PACE: Record<Preset, [string, string, string]> = {
  dentist: ["Quick decisions, like a check-up or a filling", "Most treatments", "Big decisions that take a while, like braces or implants"],
  lawyer: ["Quick questions and short calls", "Most new matters", "Matters that take time to decide, like a divorce or a dispute"],
  general: ["Quick decisions, a call or a reply", "Most enquiries", "Big purchases that take a while to decide"],
}
const QUIET = [3, 7, 14] as const
/** who might send them, by kind of business */
const COMPANY_EXAMPLE: Record<Preset, string> = {
  dentist: "For example, staff check-ups paid by an employer, or a school sending its students.",
  lawyer: "For example, a company that retains you, or an insurer that refers its customers.",
  general: "For example, a business that orders for its staff, or a partner that refers its customers.",
}

/**
 * A newly added CRM's first run: four questions about how the owner looks after the people who get in touch, one at
 * a time (as Appointments asks its two). Each answer is a CRM setting, all of them editable later in Settings.
 * 1. how someone becomes a client (the stages), 2. where enquiries come from (the website's form, new bookings),
 * 3. when to flag someone who's gone quiet, 4. whether some clients come through a company.
 */
export function CrmOnboarding() {
  const { project, data, finishSetup } = useCrm()
  const [installed] = useShared<string[]>(keys.installed(project.id), () => project.installed)
  const hasBookings = (installed ?? project.installed).includes("appointments")
  const kind: Preset = project.kind ?? "general"
  const who = CUSTOMERS[kind]
  const total = 4
  const [step, setStep] = useState(1)
  const [preset, setPreset] = useState<Preset | "custom">(kind)
  const [custom, setCustom] = useState<CrmStage[]>(STAGE_PRESETS[kind])
  const [website, setWebsite] = useState(true)
  const [bookings, setBookings] = useState(hasBookings)
  const [quiet, setQuiet] = useState<number>(7)
  const [companies, setCompanies] = useState<boolean | null>(null)
  if (!data) return null

  const stages = preset === "custom" ? custom : STAGE_PRESETS[preset]
  const stagesOk = stages.every((s) => s.name.trim())
  const Q = [
    {
      icon: KanbanSquare,
      title: `How does someone become one of your ${who}?`,
      intro: "Pick the steps closest to how it goes for you. Each person in your CRM sits at one of them, so you can see who's close to saying yes.",
      ok: stagesOk,
    },
    {
      icon: Inbox,
      title: "Where do new enquiries come from?",
      intro: `Ariyes can add people to your CRM for you, so nobody who gets in touch through ${project.domain} is missed.`,
      ok: true,
    },
    {
      icon: AlarmClock,
      title: "When should we remind you to follow up?",
      intro: "When someone hasn't heard from you for a while, they show up in Follow up today on your CRM's home.",
      ok: true,
    },
    {
      icon: Building2,
      title: `Do some ${who} come to you through a company?`,
      intro: "An employer, a school, an insurer or another business. Turning this on lets you group them, and see what each company is worth to you.",
      ok: companies !== null,
    },
  ][step - 1]
  const Icon = Q.icon

  const finish = () => finishSetup({ stages: stages.map((s) => ({ ...s, name: s.name.trim() })), quietDays: quiet, companies: !!companies, auto: { website, appointments: hasBookings && bookings } })

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-[560px] flex-col gap-6 px-4 py-10 sm:py-14">
        <div className="flex flex-col gap-3">
          <span aria-hidden className="grid size-12 place-items-center rounded-lg bg-accent-blue-subtle text-fg-link">
            <Icon className="size-6" strokeWidth={1.5} />
          </span>
          <p className="type-label-md text-fg-tertiary tabular-nums" aria-live="polite">
            Step {step} of {total}
          </p>
          <h2 className="type-h3 text-fg-primary">{Q.title}</h2>
          <p className="type-body-md text-fg-secondary">{Q.intro}</p>
        </div>

        {step === 1 && (
          <div role="radiogroup" aria-label="Stages" className="flex flex-col gap-2">
            {PRESETS.map((p) => (
              <RadioCard
                key={p}
                name="stages"
                checked={preset === p}
                onChange={() => setPreset(p)}
                title={STAGE_PRESET_LABELS[p].title}
                description={STAGE_PRESETS[p]
                  .filter((s) => s.kind === "open")
                  .map((s) => s.name)
                  .join(" · ")}
              />
            ))}
            <RadioCard name="stages" checked={preset === "custom"} onChange={() => setPreset("custom")} title="My own steps">
              {preset === "custom" ? <StagesEditor value={custom} onChange={setCustom} inUse={() => 0} /> : null}
            </RadioCard>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4 rounded-lg border border-line-default bg-surface p-4">
            <Checkbox checked={website} onCheckedChange={(v) => setWebsite(v === true)} label={`Messages from ${project.domain}`} description="Each message sent through your website's contact form becomes a new enquiry, with what they asked about." />
            {hasBookings ? (
              <Checkbox checked={bookings} onCheckedChange={(v) => setBookings(v === true)} label={`New ${who} who book online`} description={`Someone who books on your website and isn't in your CRM yet is added, with their booking in their history.`} />
            ) : (
              <p className="type-body-sm text-fg-tertiary">Add Appointments to bring in new {who} who book online too.</p>
            )}
            <p className="border-t border-line-default pt-3 type-body-sm text-fg-secondary">You can always add someone yourself, from a call or a walk-in, with Add new lead.</p>
          </div>
        )}

        {step === 3 && (
          <div role="radiogroup" aria-label="Follow-up reminders" className="flex flex-col gap-2">
            {QUIET.map((d, i) => (
              <RadioCard key={d} name="quiet" checked={quiet === d} onChange={() => setQuiet(d)} title={d === 7 ? "After a week of no contact" : d === 14 ? "After two weeks of no contact" : `After ${d} days of no contact`} description={PACE[kind][i]} />
            ))}
          </div>
        )}

        {step === 4 && (
          <div role="radiogroup" aria-label="Companies" className="flex flex-col gap-2">
            <RadioCard name="companies" checked={companies === true} onChange={() => setCompanies(true)} title="Yes, some of them" description={COMPANY_EXAMPLE[kind]} />
            <RadioCard name="companies" checked={companies === false} onChange={() => setCompanies(false)} title={`No, I deal with ${who} directly`} description="You can turn it on later in Settings." />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {step > 1 && (
            <Button variant="ghost" leadingIcon={<ArrowLeft />} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {step < total ? (
            <Button disabled={!Q.ok} onClick={() => setStep((s) => s + 1)}>
              Next
            </Button>
          ) : (
            <Button disabled={!Q.ok} onClick={finish}>
              Open my CRM
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
