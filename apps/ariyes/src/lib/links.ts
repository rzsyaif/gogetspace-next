/** the GoGetSpace app, where the website (and its Analytics) is edited */
export const GOGETSPACE_URL = process.env.NEXT_PUBLIC_GOGETSPACE_URL ?? "http://localhost:3000"

/** the website's Analytics in the GoGetSpace editor; a project shares its id with its website */
export const analyticsHref = (projectId: string) => `${GOGETSPACE_URL}/sites/${projectId}?tab=analytics`
