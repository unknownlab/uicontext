import { UiSchema } from "effect/ui"
import { Schema } from "effect"

export const StripTab = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** the full name, when the label is short: a tooltip */
	title: Schema.optional(Schema.String),
	/** unsaved changes: a dot where the × goes until it's hovered */
	dirty: Schema.optional(Schema.Boolean),
	/** false keeps the tab open: a home tab */
	closable: Schema.optional(Schema.Boolean),
})
export type StripTab = typeof StripTab.Type

export const TabStripProps = /* @__PURE__ */ Schema.Struct({
	/** the tab list's accessible name: "Open tabs" */
	label: Schema.String,
	tabs: Schema.Array(StripTab),
	/** the shown tab's id */
	current: Schema.NullOr(Schema.String),
	/** a + button at the end that asks for a new tab, named by this: "New tab" */
	addLabel: Schema.optional(Schema.String),
	agentId: Schema.optional(Schema.String),
})
export type TabStripProps = typeof TabStripProps.Type

export const TabStripEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** show this tab: set `current` */
	RequestedSelect: { id: Schema.String },
	/** close this tab: drop it, and if it was shown, show `closeTab`'s next */
	RequestedClose: { id: Schema.String },
	/** move this tab to `index` in the new order */
	RequestedMove: { id: Schema.String, index: Schema.Number },
	/** the + button */
	RequestedNew: {},
})

/** Validate against the latest document set, not a stale focus index. */
export const tabRequest = (props: TabStripProps, event: typeof TabStripEvents.Type): boolean => {
	if (event._tag === "RequestedNew") return !!props.addLabel
	const tab = props.tabs.find((item) => item.id === event.id)
	if (!tab) return false
	if (event._tag === "RequestedClose") return tab.closable !== false
	if (event._tag === "RequestedMove") return Number.isInteger(event.index) && event.index >= 0 && event.index < props.tabs.length
	return true
}

/** The tabs with `id` closed, and the one to show: its neighbour after it, else before it, when it was shown. */
export const closeTab = <T extends { readonly id: string }>(tabs: ReadonlyArray<T>, id: string, current: string | null) => {
	const at = tabs.findIndex((tab) => tab.id === id)
	if (at === -1) return { tabs, current }
	const rest = tabs.filter((tab) => tab.id !== id)
	return { tabs: rest, current: current !== id ? current : (rest[at]?.id ?? rest[at - 1]?.id ?? null) }
}

/** The tabs with `id` moved to `index`. */
export const moveTab = <T extends { readonly id: string }>(tabs: ReadonlyArray<T>, id: string, index: number): ReadonlyArray<T> => {
	const tab = tabs.find((t) => t.id === id)
	if (tab === undefined) return tabs
	const rest = tabs.filter((t) => t.id !== id)
	const to = Math.max(0, Math.min(rest.length, index))
	return [...rest.slice(0, to), tab, ...rest.slice(to)]
}
