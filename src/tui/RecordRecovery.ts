import type { OpenTui } from "@effect/ui-opentui"
import type { RecordActionRow } from "../RecordActionRow.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { tone, windowAround } from "./tone.ts"

/** Up/down keeps the action column. Left/right changes action without changing records. */
export const recoveryItems = <M>(label: string, rows: readonly RecordActionRow<M>[]) => {
	const grid = rows.map((row, y) => row.actions.map(({ kind, activate, name, label }, x) => ({
		id: `${kind}:${row.id}`, x, y, label: name, short: label, activate,
	} satisfies Action<M> & { short: string })))
	return { label, rows, grid, items: grid.flat() }
}

export const RecoveryList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof recoveryItems<M>>, height: number) => {
	const current = list.items.find((item) => item.id === at.focus.last[at.block])
	const index = current?.y ?? 0
	const row = list.rows[index]
	const { start, end } = windowAround(list.rows.length, index, Math.max(1, height - 2))
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ height: 1, wrapMode: "none", truncate: true, fg: tone.muted }).children(list.label),
		list.grid.slice(start, end).map((cells, i) => h.box.key(String(start + i)).style({ flexDirection: "row", height: 1 }).children(
			cells.map((cell) => h.box.key(cell.id).style({ flexGrow: 1, flexBasis: 0, minWidth: 0 }).children(
				actionRow(h, at, cell, cell.x === 0 ? cell.label : cell.short))))),
		row && height > 2 && h.text.style({ height: 1, wrapMode: "none", truncate: true, fg: row.urgent ? tone.danger : tone.muted })
			.children([row.detail, current?.label ?? row.name].filter(Boolean).join(" · ")),
	)
}
