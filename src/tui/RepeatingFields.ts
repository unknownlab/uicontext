import type { OpenTui } from "@effect/ui-opentui"
import { type RowActions, rowLimits, rowWords } from "../forms/RepeatingFields.core.ts"
import { type Action, actionRow, actionStrip, type Cursor, type Focus, point } from "./Actions.ts"
import { tone } from "./tone.ts"

/** Edit in the owner's field pane. Structural commands never depend on the displayed label. */
export const repeatingItems = <M, Row extends { readonly id: string }>(options: RowActions<M, Row> & {
	readonly summary: (row: Row) => string
	readonly onEdit: (id: string) => M
}) => {
	const limits = rowLimits(options)
	const items: Array<Action<M> & { readonly index: number; readonly kind: "edit" | "up" | "down" | "remove" | "add" }> = []
	options.rows.forEach((row, index) => {
		items.push({ id: `edit:${row.id}`, kind: "edit", index, x: 0, y: items.length, label: options.summary(row), disabled: !!options.disabled, activate: () => options.onEdit(row.id) })
		const move = options.onMove
		if (move && limits.count > 1) for (const kind of ["up", "down"] as const) {
			const to = index + (kind === "up" ? -1 : 1)
			items.push({ id: `${kind}:${row.id}`, kind, index, x: 0, y: items.length, label: "", disabled: !limits.move(to), activate: () => move(row.id, to) })
		}
		items.push({ id: `remove:${row.id}`, kind: "remove", index, x: 0, y: items.length, label: "", disabled: !limits.remove, activate: () => options.onRemove(row.id) })
	})
	items.push({ id: "add", kind: "add", index: limits.count, x: 0, y: items.length, label: "", disabled: !limits.add, onPress: options.onAdd })
	return { items, options }
}

/** Call after the owner accepts a removal or reorder, not when it is requested. */
export const recoverRow = (focus: Focus, block: string, previous: readonly { readonly id: string }[], rows: readonly { readonly id: string }[]) => {
	const id = focus.last[block]
	if (focus.block !== block || !id || id === "add") return focus
	const row = id.slice(id.indexOf(":") + 1)
	const index = rows.findIndex((r) => r.id === row)
	const next = rows[index < 0 ? Math.min(rows.length - 1, previous.findIndex((r) => r.id === row)) : index]
	return point(focus, block, next ? `edit:${next.id}` : "add")
}

export const RepeatingFields = <M, Row extends { readonly id: string }>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof repeatingItems<M, Row>>, visible: number) => {
	const { options, items } = list
	const words = rowWords(h, options.noun, options.rows.length, options.max)
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(`${options.legend} · ${words.status}`),
		options.description !== undefined && h.text.style({ fg: tone.muted }).children(options.description),
		actionStrip(h, at, items, (item) => actionRow(h, at, item, item.kind === "add" ? words.add : item.kind === "edit" ? item.label
			: item.kind === "remove" ? words.remove(item.index) : words.move(item.index, item.kind === "up")), visible),
	)
}
