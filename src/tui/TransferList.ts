import type { OpenTui } from "@effect/ui-opentui"
import { moved, type Side, transferLabels, type TransferListProps, transferPanel } from "../TransferList.core.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { Checkbox, type CheckItem } from "./Checkbox.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

/** One block per side. The owner keeps the two queries and tick sets, and applies or rejects
 * each change. On acceptance retain only ticks still eligible on their original side. */
export const transferItems = <M>(props: TransferListProps, side: Side, options: {
	readonly query: string
	readonly ticked: readonly string[]
	readonly onQuery: (query: string) => M
	readonly onTick: (ids: readonly string[]) => M
	readonly onChange: (chosen: readonly string[]) => M
}) => {
	const panel = transferPanel(props, side, options.query, options.ticked)
	const filter: TextFieldOptions<M> = { id: "filter", x: 0, y: 0, label: "", control: true, value: options.query, onChange: options.onQuery }
	const rows: Array<Action<M> | CheckItem<M>> = [{ id: "all", x: 0, y: 1, label: "", checked: panel.allState === "true",
		indeterminate: panel.allState === "mixed", disabled: !panel.movable.size, activate: () => options.onTick(panel.toggleAll()) }]
	for (const item of panel.shown) rows.push({ id: `row:${item.id}`, label: item.label, description: item.description, x: 0, y: rows.length + 1,
		checked: panel.checked.has(item.id), disabled: !!item.disabled, activate: () => options.onTick(panel.toggle(item.id)) })
	for (const all of [false, true]) rows.push({ id: all ? "moveAll" : "move", x: 0, y: rows.length + 1, label: "",
		disabled: all ? !panel.movable.size : !panel.selected.length,
		activate: () => options.onChange(moved(props.chosen, all ? [...panel.movable] : panel.selected, side)) })
	return { props, side, panel, filter, rows, items: props.searchable === false ? rows : [filter, ...rows] }
}

/** Render the block in its own pane. Reserve three lines for search and one for the heading. */
export const TransferList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof transferItems<M>>, visible: number) => {
	const { props, side, panel, filter, rows } = list
	const labels = transferLabels(h, props, side)
	const summary = panel.shown.length ? labels.count(panel.checked.size, panel.all.length) : labels.empty(panel.all.length)
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		h.text.style({ fg: tone.muted, height: 1, wrapMode: "none", truncate: true }).children(`${labels.title} · ${summary}`),
		props.searchable !== false && TextField(h, at, { ...filter, label: labels.search, placeholder: labels.placeholder }),
		actionStrip(h, at, rows, (item) => "checked" in item
			? Checkbox(h, at, item.id === "all" ? { ...item, label: labels.select } : item)
			: actionRow(h, at, item, item.id === "move" ? labels.move : labels.moveAll), visible),
	)
}
