import { Schema } from "effect"

export const ResizablePanel = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	/** What the panel holds, naming its handle for assistive technology: "Messages". */
	label: Schema.String,
	/** Its size before anyone resizes it, as a percentage. The defaults should add up to 100. */
	defaultSize: Schema.Number,
	/** The smallest it gets, as a percentage; 10 by default. */
	min: Schema.optional(Schema.Number),
	/** The largest it gets, as a percentage; 90 by default. */
	max: Schema.optional(Schema.Number),
	/** It can fold away: drag past half its minimum, press Enter on its handle, or double-click it. */
	collapsible: Schema.optional(Schema.Boolean),
})
export type ResizablePanel = typeof ResizablePanel.Type

export const minOf = (p: ResizablePanel) => p.min ?? 10
export const maxOf = (p: ResizablePanel) => p.max ?? 90
const round = (n: number) => Math.round(n * 100) / 100

/**
 * Moves the boundary after panel `handle` to `at` (a percentage from the group's start), keeping both
 * neighbours within their limits. A collapsible neighbour dragged below half its minimum folds to 0.
 */
export const moveHandle = (panels: ReadonlyArray<ResizablePanel>, sizes: ReadonlyArray<number>, handle: number, at: number, fold = true): ReadonlyArray<number> => {
	const a = panels[handle]
	const b = panels[handle + 1]
	if (a === undefined || b === undefined) return sizes
	const before = sizes.slice(0, handle).reduce((s, n) => s + n, 0)
	const pair = (sizes[handle] ?? 0) + (sizes[handle + 1] ?? 0)
	let first = at - before
	if (fold && a.collapsible === true && first < minOf(a) / 2) first = 0
	else if (fold && b.collapsible === true && pair - first < minOf(b) / 2) first = pair
	else {
		const low = Math.max(minOf(a), pair - maxOf(b))
		const high = Math.min(maxOf(a), pair - minOf(b))
		first = Math.min(high, Math.max(low, first))
	}
	return sizes.map((s, i) => (i === handle ? round(first) : i === handle + 1 ? round(pair - first) : s))
}

/** Discrete changes for keyboards and touch controls. The owner remembers the last nonzero
 * percentage of each panel, so folding doesn't destroy the user's preferred split. */
export const resizeSteps = (panels: readonly ResizablePanel[], sizes: readonly number[], last: readonly number[], step = 5) =>
	panels.slice(0, -1).map((panel, handle) => {
		const at = sizes.slice(0, handle + 1).reduce((sum, size) => sum + size, 0)
		const move = (delta: number) => {
			const next = moveHandle(panels, sizes, handle, at + delta, false)
			const change = (next[handle] ?? 0) - (sizes[handle] ?? 0)
			return change * delta > 0 ? next : undefined
		}
		const folded = toggle(panels, sizes, last, handle)
		return { panel, handle, decrease: move(-step), increase: move(step), folded }
	})

/** The panel a handle folds: the collapsible neighbour, the one before it first. */
const foldable = (panels: ReadonlyArray<ResizablePanel>, handle: number) =>
	panels[handle]?.collapsible === true ? handle : panels[handle + 1]?.collapsible === true ? handle + 1 : -1

export const toggle = (panels: ReadonlyArray<ResizablePanel>, sizes: ReadonlyArray<number>, last: ReadonlyArray<number>, handle: number) => {
	const index = foldable(panels, handle)
	if (index === -1) return null
	const other = index === handle ? handle + 1 : handle
	const pair = (sizes[index] ?? 0) + (sizes[other] ?? 0)
	const restored = Math.min(pair - minOf(panels[other]!), Math.max(minOf(panels[index]!), last[index] ?? panels[index]!.defaultSize))
	const next = (sizes[index] ?? 0) === 0 ? restored : 0
	return sizes.map((s, i) => (i === index ? round(next) : i === other ? round(pair - next) : s))
}
