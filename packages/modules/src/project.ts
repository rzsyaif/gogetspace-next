import type { ToolId } from "./catalog"

/**
 * A project is one website. Publishing a GoGetSpace site (and signing up) creates the Ariyes account and a
 * project with the same name, with the default tools and the modules the site was built with already installed.
 */
export interface Project {
  id: string
  name: string
  /** the live address of the website */
  domain: string
  plan: "Free" | "Starter" | "Business"
  /** add-ons installed on this project, in the order they were added (defaults are always there) */
  installed: ToolId[]
  /** for money amounts in previews */
  currency: string
  /** the kind of business the site was built for (its GoGetSpace playbook); picks wording and suggestions */
  kind?: BusinessKind
}

export type BusinessKind = "dentist" | "lawyer" | "general"

/** what each kind of business calls the people it serves */
export const CUSTOMERS: Record<BusinessKind, string> = { dentist: "patients", lawyer: "clients", general: "customers" }

/** monthly price of each plan, in USD (add-ons are on top, per website) */
export const PLAN_PRICE: Record<Project["plan"], number> = { Free: 0, Starter: 9, Business: 19 }

export interface Member {
  name: string
  email: string
  role: "Owner" | "Admin" | "Staff"
}
