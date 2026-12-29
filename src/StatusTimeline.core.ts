import { type LabelOwner, labels, localeRead } from "./locale/labels.ts"
import { agentPlanLabels } from "./locale/en/agentPlan.ts"
import { paginationLabels } from "./locale/en/pagination.ts"

export type TimelineState = "done" | "current" | "upcoming" | "failed"
export interface StatusHistory {
	readonly label: string
	readonly steps: readonly { readonly title: string; readonly state: TimelineState; readonly time?: string; readonly datetime?: string; readonly description?: string; readonly meta?: string }[]
	readonly working?: boolean
	readonly density?: "comfortable" | "compact"
	readonly locale?: string
	readonly timeZone?: string
}

const { t } = labels({ ...agentPlanLabels, ...paginationLabels })
const states = { done: "agentPlan.done", current: "agentPlan.now", upcoming: "pagination.next", failed: "agentPlan.failed" } as const
const timeOf = (value: string | undefined, locale?: string, timeZone?: string) => {
	if (!value || !Number.isFinite(Date.parse(value))) return value
	try {
		return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone }).format(new Date(value))
	} catch {
		return value
	}
}
export const timelineRows = (h: LabelOwner, options: StatusHistory) => options.steps.map((step, index) => {
	const time = step.time ?? timeOf(step.datetime, options.locale ?? localeRead(h)?.locale, options.timeZone)
	const busy = step.state === "current" && options.working !== false
	const mark = step.state === "done" ? "✓" : step.state === "failed" ? "!" : step.state === "upcoming" ? "○" : busy ? "…" : "●"
	return { ...step, busy, id: `${index}:${step.title}`, caption: `${mark} ${t(h, states[step.state])}: ${step.title}`, detail: [time, step.meta].filter(Boolean).join(" · ") }
})
