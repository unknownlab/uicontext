import type { OpenTui } from "@effect/ui-opentui"
import { sortableRows, type SortOptions } from "../SortableList.core.ts"
import { actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export const sortableItems = <M>(options: SortOptions<M>) => {
	const items = sortableRows(options).flatMap((row, i) => row.moves.map((move, j) => ({ ...move, x: 0, y: i * 2 + j, row, label: row.title })))
	return { items, label: options.label }
}

export const SortableList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof sortableItems<M>>, visible: number) => {
	const selected = list.items.find((item) => item.id === at.focus.last[at.block])?.row
	const detail = [selected?.item.description, selected?.item.meta].filter(Boolean).join(" · ")
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(list.label),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, `${item.sign} ${item.row.position} ${item.row.title}`), visible),
		!!detail && h.text.style({ fg: tone.muted }).children(detail))
}
