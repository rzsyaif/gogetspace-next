"use client"

import { useState } from "react"
import { Lock, Plus } from "lucide-react"
import { Alert, Button, SegmentedControl, dotted } from "@gogetspace/baseplate"
import { cn } from "@gogetspace/baseplate/cn"
import { planInfo, type Plan } from "@/lib/plans"
import { TOP_PAGES, dailyStats, type DayStat, type Site } from "@/lib/account/data"
import { GOAL_SOURCES, outcome, recipeFor, toolById, type Outcome, type SiteAnalytics } from "@/lib/account/analytics"
import { accountActions, useAccountState } from "@/lib/account/store"
import { AreaChart, BarList, StatTile } from "./charts"
import { PanelHeader, PanelSection } from "./panel"
import { GoalStep } from "./analytics-goal"
import { ConnectTools } from "./analytics-tools"

const PERIODS = [
  { days: 7, label: "7 days", needs: "free" as Plan },
  { days: 30, label: "30 days", needs: "starter" as Plan },
  { days: 365, label: "12 months", needs: "business" as Plan },
]

// the prototype's "today", so labels stay stable between renders
const TODAY = new Date(2026, 9, 28)
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" })
const dateAgo = (ago: number) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - ago)
const pct = (v: number) => `${(v * 100).toFixed(1)}%`
const sum = (d: DayStat[], k: "visitors" | "enquiries") => d.reduce((n, x) => n + x[k], 0)

// a little day-to-day wobble per goal so the goal's line isn't the visitors line scaled down
const wobble = (ago: number, g: Outcome) => 0.8 + (((ago + 1) * (g.length * 13 + 7)) % 41) / 100
const dayCount = (d: DayStat, g: Outcome, rate: number) => (g === "enquiries" ? d.enquiries : Math.round(d.visitors * rate * wobble(d.ago, g)))
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const money = (v: number) => `RM ${Math.round(v).toLocaleString("en")}`

/**
 * Per-site analytics built from the owner's goal: publish first, confirm the goal, then a dashboard whose headline,
 * funnel and breakdowns come from that goal's recipe. Other tools are optional extras at the bottom.
 */
export function AnalyticsPanel({
  site,
  plan,
  onUpgrade,
  onPublish,
  onFinish,
  onAddModule,
}: {
  site: Site
  plan: Plan
  onUpgrade: () => void
  /** publish a built site */
  onPublish: () => void
  /** a site still being planned: back to the agent */
  onFinish: () => void
  onAddModule: () => void
}) {
  const saved = useAccountState().analytics?.[site.id]
  const [editing, setEditing] = useState(false)

  if (site.status !== "live") return <PublishFirst site={site} onPublish={site.built ? onPublish : onFinish} />
  if (!saved || editing)
    return (
      <GoalStep
        site={site}
        current={saved}
        onCancel={saved ? () => setEditing(false) : undefined}
        onDone={(v) => {
          accountActions.setAnalytics(site.id, v)
          setEditing(false)
        }}
      />
    )
  return <Dashboard site={site} plan={plan} a={saved} onUpgrade={onUpgrade} onChangeGoal={() => setEditing(true)} onAddModule={onAddModule} />
}

/** before publishing: a faded sample of what's coming, and the one thing to do first */
function PublishFirst({ site, onPublish }: { site: Site; onPublish: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <PanelHeader title="Analytics" description={site.name} />
      <div className="relative overflow-hidden rounded-xl border border-line-default">
        <div aria-hidden className="pointer-events-none flex select-none flex-col gap-4 p-5 opacity-35 blur-[1px]">
          <div className="grid grid-cols-3 gap-3">
            {["Bookings", "Visitors who booked", "Visitors"].map((l, i) => (
              <StatTile key={l} label={l} value={["86", "3.4%", "2,540"][i]} />
            ))}
          </div>
          <div className="flex flex-col gap-2 rounded-lg border border-line-default bg-surface p-4">
            {[100, 71, 5, 3].map((w, i) => (
              <div key={i} className="h-6 rounded-sm bg-blue-500" style={{ width: `${Math.max(w, 4)}%`, opacity: 1 - i * 0.18 }} />
            ))}
          </div>
        </div>
        <div className="absolute inset-0 grid place-items-center bg-surface/80 p-6">
          <div className="flex max-w-md flex-col items-center gap-3 text-center">
            <h2 className="type-h4 text-fg-primary">{site.built ? "Publish your site to start counting" : "Finish your site, then publish it"}</h2>
            <p className="type-body-md text-fg-secondary">
              Analytics count what happens on your live site. After you publish, tell us what you want more of and we&apos;ll build this page around it.
            </p>
            <Button onClick={onPublish}>{site.built ? "Publish your site" : "Finish your site"}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Dashboard({ site, plan, a, onUpgrade, onChangeGoal, onAddModule }: { site: Site; plan: Plan; a: SiteAnalytics; onUpgrade: () => void; onChangeGoal: () => void; onAddModule: () => void }) {
  const [days, setDays] = useState(7)
  const [locked, setLocked] = useState<(typeof PERIODS)[number] | null>(null)
  const allowed = planInfo(plan).analyticsDays
  const modules = site.modules?.map((m) => m.id) ?? []
  const goal = outcome(a.main)
  const recipe = recipeFor(a.main, modules)
  // what the numbers actually count: the goal, or a stand-in until a module can measure it
  const noun = recipe.stands?.noun ?? goal.noun

  const all = dailyStats(site.id)
  const waiting = all.length === 0
  const period = all.slice(-days)
  const before = all.slice(-days * 2, -days)
  const full = before.length === days
  const count = (d: DayStat[], g: Outcome) => d.reduce((n, x) => n + dayCount(x, g, recipeFor(g, modules).rate), 0)
  const visitors = sum(period, "visitors")
  const done = count(period, a.main)
  const prevDone = count(before, a.main)
  const change = (now: number, prev: number) => (full && prev ? now / prev - 1 : null)
  const rate = done / Math.max(1, visitors)
  const prevRate = prevDone / Math.max(1, sum(before, "visitors"))

  // a year reads better by week
  const points =
    days === 365
      ? Array.from({ length: Math.floor(period.length / 7) }, (_, i) => {
          const wk = period.slice(i * 7, i * 7 + 7)
          const d = dateAgo(wk[0].ago)
          return { label: d.getDate() <= 7 ? MONTH.format(d) : DAY.format(d), value: count(wk, a.main) }
        })
      : period.map((d) => ({ label: DAY.format(dateAgo(d.ago)), value: dayCount(d, a.main, recipe.rate) }))

  const ads = Object.keys(a.connected).map(toolById).filter((t) => t.ads)
  const dash = waiting ? "–" : null

  return (
    <div className="flex flex-col gap-6">
      <PanelHeader
        title="Analytics"
        description={dotted(`${site.name} · Built around ${goal.noun}`)}
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={onChangeGoal}>
              Change goal
            </Button>
            {!waiting && (
              <SegmentedControl
                label="Period"
                size="sm"
                value={days}
                onChange={(v) => {
                  const p = PERIODS.find((x) => x.days === v)!
                  if (p.days > allowed) setLocked(p)
                  else {
                    setLocked(null)
                    setDays(v)
                  }
                }}
                options={PERIODS.map((p) => ({ value: p.days, label: p.label, icon: p.days > allowed ? <Lock /> : undefined, tooltip: p.days > allowed ? `${planInfo(p.needs).name} plan` : undefined }))}
              />
            )}
          </>
        }
      />

      {locked && (
        <Alert
          tone="info"
          size="sm"
          title={`${locked.label} of history comes with ${planInfo(locked.needs).name}`}
          actions={
            <>
              <Button size="sm" onClick={onUpgrade}>See plans</Button>
              <Button size="sm" variant="secondary" onClick={() => setLocked(null)}>Not now</Button>
            </>
          }
          onDismiss={() => setLocked(null)}
        >
          Upgrading {site.name} keeps the numbers you already have — older history appears straight away.
        </Alert>
      )}

      {waiting && (
        <Alert tone="info" size="sm" title="Counting your first visitors">
          Your site was just published. The first numbers show up within a day.
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <StatTile className="max-xl:col-span-2" label={recipe.stands?.label ?? cap(goal.noun)} value={dash ?? done.toLocaleString("en")} delta={change(done, prevDone)} />
          <StatTile label={`Visitors who ${recipe.stands?.did ?? goal.did}`} value={dash ?? pct(rate)} delta={full && prevRate ? rate / prevRate - 1 : null} />
          <StatTile label="Visitors" value={dash ?? visitors.toLocaleString("en")} delta={change(visitors, sum(before, "visitors"))} />
        </div>
        {recipe.note && <p className="type-caption text-fg-tertiary">{recipe.note}</p>}
      </div>

      {ads.length > 0 && <AdsSection names={ads.map((t) => t.name)} days={days} noun={noun} one={recipe.stands?.one ?? goal.one} done={done} waiting={waiting} />}

      <PanelSection title={`From visit to ${goal.one}`}>
        <Funnel steps={recipe.steps} visitors={visitors} done={done} waiting={waiting} onAddModule={onAddModule} />
      </PanelSection>

      {!waiting && (
        <PanelSection title={days === 365 ? `${cap(noun)} per week` : `${cap(noun)} per day`}>
          <AreaChart points={points} label={`${cap(noun)} per ${days === 365 ? "week" : "day"}`} unit={noun} />
        </PanelSection>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <PanelSection title={`Where ${noun} come from`}>
          {waiting ? <Later /> : <BarList rows={GOAL_SOURCES.map((s) => ({ label: s.source, value: Math.round(done * s.share) }))} />}
        </PanelSection>
        <PanelSection title={`Pages that lead to ${noun}`}>
          {waiting ? <Later /> : <BarList rows={TOP_PAGES.map((p) => ({ label: p.page, value: Math.round(done * p.share) }))} />}
        </PanelSection>
      </div>

      {a.extra.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="type-h6 text-fg-primary">Also counting</h2>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {a.extra.map((g) => (
              <StatTile key={g} label={cap(outcome(g).noun)} value={dash ?? count(period, g).toLocaleString("en")} delta={change(count(period, g), count(before, g))} />
            ))}
          </div>
        </section>
      )}

      <ConnectTools site={site} connected={a.connected} />
    </div>
  )
}

function Later() {
  return <p className="py-6 text-center type-body-sm text-fg-tertiary">Shows up once people start visiting.</p>
}

/** each step as a share of visitors; a step the site can't measure yet says which module would */
function Funnel({ steps, visitors, done, waiting, onAddModule }: { steps: ReturnType<typeof recipeFor>["steps"]; visitors: number; done: number; waiting: boolean; onAddModule: () => void }) {
  const last = steps.filter((s) => !s.needs).length - 1
  const value = (i: number, share: number) => (i === 0 ? visitors : i === last ? done : Math.round(visitors * share))
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) =>
        s.needs ? (
          <li key={s.label} className="flex flex-col gap-3 rounded-md border border-dashed border-line-strong px-4 py-3 sm:flex-row sm:items-center">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="type-label-md text-fg-secondary">{s.label}</span>
              <span className="type-body-sm text-fg-tertiary">{s.needs.why}</span>
            </span>
            <Button size="sm" variant="secondary" className="self-start sm:self-auto" onClick={onAddModule}>
              <Plus aria-hidden />
              Add {s.needs.name}
            </Button>
          </li>
        ) : (
          <li key={s.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline gap-2">
              <span className="min-w-0 flex-1 truncate type-body-sm text-fg-primary">{s.label}</span>
              {!waiting && (
                <>
                  <span className="type-label-md text-fg-primary tabular-nums">{value(i, s.share).toLocaleString("en")}</span>
                  <span className="w-14 text-right type-caption text-fg-tertiary tabular-nums">{i === 0 ? "" : pct(value(i, s.share) / Math.max(1, visitors))}</span>
                </>
              )}
            </div>
            <div className="h-3 rounded-full bg-accent-blue-subtle">
              <div className={cn("h-3 rounded-full bg-blue-500", waiting && "hidden")} style={{ width: `${Math.max((value(i, s.share) / Math.max(1, visitors)) * 100, 1.5)}%` }} />
            </div>
          </li>
        ),
      )}
    </ol>
  )
}

/** once an ad account is connected: what the ads cost and what they brought, in the goal's terms */
function AdsSection({ names, days, noun, one, done, waiting }: { names: string[]; days: number; noun: string; one: string; done: number; waiting: boolean }) {
  const spent = 41.5 * days * names.length
  const fromAds = Math.round(done * 0.22)
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="type-h6 text-fg-primary">Ads</h2>
        <span className="type-caption text-fg-tertiary">{names.join(", ")}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <StatTile label="Spent on ads" value={waiting ? "–" : money(spent)} />
        <StatTile label={`${cap(noun)} from ads`} value={waiting ? "–" : fromAds.toLocaleString("en")} />
        <StatTile className="max-xl:col-span-2" label={`Cost per ${one}`} value={waiting || !fromAds ? "–" : money(spent / fromAds)} />
      </div>
    </section>
  )
}
