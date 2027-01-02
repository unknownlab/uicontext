import { starters } from "../../scripts/starters.ts"

export const sourceHosts = ["desktop", "tui"] as const
export type SourceHost = typeof sourceHosts[number]
export const sourceExamples = Object.values(starters).filter((app) => app.keyboard)
export const sourceHref = (slug: string, host: SourceHost) => `/examples/${slug}-${host}.zip`
export const screenshotHref = (slug: string, host: SourceHost) => `/previews/${slug}-${host}.webp`
