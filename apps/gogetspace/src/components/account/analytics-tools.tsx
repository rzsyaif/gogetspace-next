"use client"

import { useEffect, useState } from "react"
import { BarChart3, Loader2 } from "lucide-react"
import { Alert, Badge, Button, Dialog, DialogContent, Field, Select, Toast } from "@gogetspace/baseplate"
import { cn } from "@gogetspace/baseplate/cn"
import { TOOLS, type Tool } from "@/lib/account/analytics"
import type { Site } from "@/lib/account/data"
import { accountActions } from "@/lib/account/store"
import { PanelSection } from "./panel"

/** Optional extras under the dashboard: other analytics tools, then marketing tools. Nothing here is needed. */
export function ConnectTools({ site, connected }: { site: Site; connected: Record<string, string> }) {
  const [open, setOpen] = useState<Tool | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const group = (g: Tool["group"]) => TOOLS.filter((t) => t.group === g)
  return (
    <PanelSection title="Connect more tools">
      <p className="-mt-2 type-body-sm text-fg-secondary">Optional. Everything above already works without them.</p>
      <ToolGroup title="Analytics tools">
        <li className="flex items-center gap-3 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent-blue-subtle text-fg-link">
            <BarChart3 aria-hidden className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="type-label-md text-fg-primary">GoGetSpace Analytics</span>
            <span className="type-body-sm text-fg-secondary">Built in. No cookies, so visitors aren&apos;t asked.</span>
          </span>
          <Badge tone="success">On</Badge>
        </li>
        {group("analytics").map((t) => (
          <ToolRow key={t.id} tool={t} account={connected[t.id]} onConnect={() => setOpen(t)} onDisconnect={() => accountActions.disconnectTool(site.id, t.id)} />
        ))}
      </ToolGroup>
      <ToolGroup title="Marketing tools">
        {group("marketing").map((t) => (
          <ToolRow key={t.id} tool={t} account={connected[t.id]} onConnect={() => setOpen(t)} onDisconnect={() => accountActions.disconnectTool(site.id, t.id)} />
        ))}
      </ToolGroup>

      {open && (
        <ConnectDialog
          key={open.id}
          site={site}
          tool={open}
          onClose={() => setOpen(null)}
          onConnected={(t, account) => {
            accountActions.connectTool(site.id, t.id, account)
            setOpen(null)
            setToast(t.ads ? `${t.name} connected. Your ads now show at the top of this page` : `${t.name} connected`)
          }}
        />
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
        {toast && <Toast message={toast} className="pointer-events-auto animate-[bp-dialog-in_200ms_ease-out]" />}
      </div>
    </PanelSection>
  )
}

function ToolGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <h3 className="type-label-md text-fg-tertiary">{title}</h3>
      <ul className="flex flex-col divide-y divide-line-default">{children}</ul>
    </div>
  )
}

function ToolLogo({ tool }: { tool: Tool }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-md border border-line-default bg-surface">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/integrations/${tool.id}.svg`} alt="" width={20} height={20} className={cn("size-5 object-contain", tool.id === "tiktok" && "dark:invert")} />
    </span>
  )
}

function ToolRow({ tool, account, onConnect, onDisconnect }: { tool: Tool; account?: string; onConnect: () => void; onDisconnect: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <ToolLogo tool={tool} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-label-md text-fg-primary">{tool.name}</span>
        <span className="type-body-sm text-fg-secondary">{account ? `Connected to ${account}` : tool.what}</span>
      </span>
      {account ? (
        <span className="flex items-center gap-2">
          <Badge tone="success">Connected</Badge>
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        </span>
      ) : (
        <Button size="sm" variant="secondary" onClick={onConnect}>
          Connect
        </Button>
      )}
    </li>
  )
}

/** a pretend sign-in: sign in with the provider, pick the account, done */
function ConnectDialog({ site, tool, onClose, onConnected }: { site: Site; tool: Tool; onClose: () => void; onConnected: (t: Tool, account: string) => void }) {
  const [stage, setStage] = useState<"start" | "signing" | "pick">("start")
  const [account, setAccount] = useState(() => tool.accounts(site)[0])
  useEffect(() => {
    if (stage !== "signing") return
    const t = setTimeout(() => setStage("pick"), 900)
    return () => clearTimeout(t)
  }, [stage])

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        title={`Connect ${tool.name}`}
        description={tool.what}
        footer={
          stage === "pick" ? (
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={() => onConnected(tool, account)}>Connect</Button>
            </>
          ) : (
            <Button disabled={stage === "signing"} onClick={() => setStage("signing")}>
              {stage === "signing" && <Loader2 aria-hidden className="animate-spin" />}
              {stage === "signing" ? "Signing in" : `Continue with ${tool.signIn}`}
            </Button>
          )
        }
      >
        <div className="flex items-center gap-3">
          <ToolLogo tool={tool} />
          <p className="type-body-sm text-fg-secondary">
            {stage === "pick"
              ? `Signed in with ${tool.signIn}. Choose where ${site.name} should send its numbers.`
              : `You'll sign in with ${tool.signIn}. We only read your numbers and never post or spend anything.`}
          </p>
        </div>
        {stage === "pick" && (
          <Field label="Account">
            <Select value={account} onValueChange={setAccount} options={tool.accounts(site).map((a) => ({ value: a, label: a }))} />
          </Field>
        )}
        {tool.cookies && (
          <Alert tone="info" size="sm" title="We'll add a cookie notice to your site">
            {tool.name} uses cookies, so visitors are asked first. People who say no are still counted by GoGetSpace Analytics.
          </Alert>
        )}
      </DialogContent>
    </Dialog>
  )
}
