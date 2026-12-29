import type { OpenTui } from "@effect/ui-opentui"
import { type ResizablePanel, resizeSteps } from "../Resizable.core.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"

/** Round boundaries, not panel widths. Every terminal cell belongs to exactly one panel. */
export const panelCells = (length: number, sizes: readonly number[]) => {
	const total = Math.max(0, Math.floor(length))
	let percent = 0
	let used = 0
	return sizes.map((size, i) => {
		percent += size
		const end = i === sizes.length - 1 ? total : Math.min(total, Math.max(used, Math.round(total * percent / 100)))
		const cells = end - used
		used = end
		return cells
	})
}

export const resizeItems = <M>(options: {
	readonly panels: readonly ResizablePanel[]
	readonly sizes: readonly number[]
	readonly last: readonly number[]
	readonly length: number
	readonly direction?: "horizontal" | "vertical"
	readonly onResize: (sizes: readonly number[]) => M
}) => {
	const items: Action<M>[] = []
	for (const { panel, handle, decrease, increase, folded } of resizeSteps(options.panels, options.sizes, options.last)) {
		const add = (sign: string, sizes?: readonly number[]) => items.push({ id: `${sign}:${panel.id}`, x: 0, y: items.length,
			label: `${panel.label} ${options.sizes[handle]}% ${sign}${sizes ? ` → ${sizes[handle]}%` : ""}`, disabled: !sizes,
			...(sizes ? { activate: () => options.onResize(sizes) } : {}) })
		add("−", decrease)
		add("+", increase)
		if (folded) add("↔", folded)
	}
	return { items, vertical: options.direction === "vertical", panels: options.panels, cells: panelCells(options.length, options.sizes) }
}

/** Pass the space left after reserving the action strip. Use the same cell counts for focus geometry. */
export const ResizablePanels = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof resizeItems<M>>, visible: number,
	draw: (id: string, cells: number) => OpenTui.NoTextInput<M, R>) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.box.style({ flexDirection: list.vertical ? "column" : "row", flexGrow: 1, minHeight: 0 }).children(list.panels.map((panel, i) => {
			const cells = list.cells[i] ?? 0
			return h.box.key(panel.id).style({ ...(list.vertical ? { height: cells } : { width: cells }), overflow: "hidden", flexShrink: 0 }).children(draw(panel.id, cells))
		})), actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible))
