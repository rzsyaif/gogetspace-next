"use client"

import { useState } from "react"
import { AppWindow, Check, Plus } from "lucide-react"
import { Button, Dialog, DialogContent } from "@gogetspace/baseplate"
import { cn } from "@gogetspace/baseplate/cn"
import { CUSTOMERS, GENERAL_SHOWCASE, PLAN_PRICE, SHOWCASE, showcaseOf, toolById, type Project, type Showcase, type Tool, type ToolId } from "@gogetspace/modules"
import { BookingFlowPreview, ModulePreview } from "@gogetspace/modules/previews"
import { ToolGlyph } from "./tool-icon"

const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`

/**
 * The tool's previews: a clinic or a law firm gets its niche's GoGetSpace module (a law firm's Appointments is the
 * Consultations module), any other business the plain version, and a tool with neither a page from its description.
 */
function showcaseFor(tool: Tool, project: Project): Showcase {
  const ids = tool.gogetspaceModules ?? []
  const niche = project.kind === "dentist" ? ids[0] : project.kind === "lawyer" ? ids.slice(1).find((x) => SHOWCASE[x]) : undefined
  if (niche && SHOWCASE[niche]) return SHOWCASE[niche]
  if (GENERAL_SHOWCASE[tool.id]) return GENERAL_SHOWCASE[tool.id]
  return { ...showcaseOf(tool.id, tool.name, [tool.description]), about: tool.description }
}

/**
 * Adding a tool from the home screen, the same popup as GoGetSpace's Modules page: what it looks like for customers
 * and for the owner, what it does, where it's managed, and what the next payment will be. Add puts it on the home
 * screen; tools that need a first setup ask their questions the first time they're opened.
 */
export function AddToolDialog({ tool, project, installed, onClose, onAdd }: { tool: ToolId | null; project: Project; installed: ToolId[]; onClose: () => void; onAdd: (id: ToolId) => void }) {
  return (
    <Dialog open={!!tool} onOpenChange={(o) => !o && onClose()}>
      {tool && <Flow key={tool} tool={toolById(tool)} project={project} installed={installed} onClose={onClose} onAdd={onAdd} />}
    </Dialog>
  )
}

function Flow({ tool, project, installed, onClose, onAdd }: { tool: Tool; project: Project; installed: ToolId[]; onClose: () => void; onAdd: (id: ToolId) => void }) {
  const sc = showcaseFor(tool, project)
  const [view, setView] = useState<"customer" | "owner">("customer")
  const who = CUSTOMERS[project.kind ?? "general"]
  const extra = tool.price ?? 0
  const plan = PLAN_PRICE[project.plan]
  const current = installed.reduce((n, id) => n + (toolById(id).price ?? 0), 0)
  const next = plan + current + extra

  return (
    <DialogContent
      title={
        <span className="flex items-center gap-3">
          <ToolGlyph tool={tool} className="size-7 shrink-0" />
          {tool.name}
        </span>
      }
      className="max-w-[960px] sm:h-[min(720px,calc(100dvh-32px))]"
      scroll={false}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row [&>*]:max-sm:w-full">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            leadingIcon={<Plus />}
            onClick={() => {
              onAdd(tool.id)
              onClose()
            }}
          >
            {extra ? `Add for ${money(extra)}/month` : "Add for free"}
          </Button>
        </div>
      }
    >
      {/* the preview stays put and only the description beside it scrolls; on a phone (a bottom sheet) both scroll
          between the fixed header and the Add button */}
      <div className="-mb-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pb-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8 md:overflow-hidden md:pb-0">
        <div className="flex shrink-0 flex-col gap-3 rounded-lg bg-subtle p-3 md:gap-4 md:self-start md:p-4">
          {sc.kind === "booking" ? (
            <BookingFlowPreview sc={sc} who={who} />
          ) : (
            <>
              <div role="group" aria-label="Preview" className="grid grid-cols-2 gap-1 rounded-md bg-surface p-1">
                {(
                  [
                    ["customer", `For ${who}`],
                    ["owner", "For you"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                    className={cn("rounded-sm px-2 py-2 type-label-sm focus-visible:outline-none focus-visible:focus-ring", view === id ? "bg-accent-blue-subtle text-fg-link" : "text-fg-secondary hover:text-fg-primary")}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="max-md:-my-[38px] max-md:scale-[0.8]">
                <ModulePreview sc={sc} view={view} />
              </div>
              <p className="text-center type-caption text-fg-tertiary max-md:hidden">{view === "customer" ? `On ${project.domain}, phone and desktop` : `In Ariyes, from ${tool.name}`}</p>
            </>
          )}
        </div>

        <div className="flex flex-col gap-5 md:-mx-1 md:h-full md:min-h-0 md:overflow-y-auto md:overscroll-contain md:px-1 md:pb-6">
          <p className="type-body-md text-fg-primary">{sc.about}</p>

          <div className="flex flex-col gap-2">
            <p className="type-label-md text-fg-primary">What you can do</p>
            <ul className="flex flex-col gap-2">
              {sc.features.map((f) => (
                <li key={f} className="flex gap-2 type-body-sm text-fg-secondary">
                  <Check className="mt-0.5 size-4 shrink-0 text-fg-brand" aria-hidden /> {f}
                </li>
              ))}
            </ul>
          </div>

          <p className="flex gap-2 type-body-sm text-fg-secondary">
            <AppWindow className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              It&apos;s added to {project.name} only, and opens from your home screen.
              {tool.id === "crm" || tool.id === "appointments" ? " The first time, a few quick questions set it up the way you work." : ""}
            </span>
          </p>

          <div className="flex flex-col gap-2 rounded-lg bg-subtle p-4" aria-live="polite">
            {extra === 0 ? (
              <p className="type-body-sm text-fg-secondary">Free, your bill doesn&apos;t change.</p>
            ) : (
              <>
                <Line label={`${project.plan} plan`} value={`${money(plan)}/mo`} />
                <Line label="Tools you already pay for" value={`${money(current)}/mo`} />
                <Line label={tool.name} value={`+${money(extra)}/mo`} strong />
                <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line-default pt-3">
                  <span className="type-label-md text-fg-primary">Next payment</span>
                  <span className="type-h6 text-fg-primary tabular-nums">{money(next)}</span>
                </div>
                <p className="type-caption text-fg-tertiary">Today you pay {money(Math.round(extra * 0.5 * 100) / 100)} for the rest of this period. Remove it any time, it stays on until the period you&apos;ve paid for ends.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </DialogContent>
  )
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className={cn("min-w-0 type-body-sm", strong ? "text-fg-primary" : "text-fg-secondary")}>{label}</span>
      <span className={cn("shrink-0 type-body-sm tabular-nums", strong ? "font-semibold text-fg-primary" : "text-fg-secondary")}>{value}</span>
    </div>
  )
}
