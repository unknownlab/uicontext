import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"
import { windowAround } from "./tone.ts"

export interface Tab<M> extends Action<M> {
	readonly selected: boolean
}
/** Choose the geometry when laying out the screen, not in the key handler. On a narrow screen
 * use vertical tabs, or pass a visible count to Tabs to scroll the strip around the cursor. */
export const tabItems = <M, V extends string>(options: {
	readonly items: readonly { readonly value: V; readonly label: string; readonly disabled?: boolean | undefined; readonly count?: number | undefined }[]
	readonly value: V | null
	readonly onChange: (value: V) => M
	readonly vertical?: boolean
}): Tab<M>[] => options.items.map((item, index) => ({
	id: item.value, x: options.vertical ? 0 : index, y: options.vertical ? index : 0, disabled: !!item.disabled,
	label: item.count === undefined ? item.label : `${item.label} (${item.count})`, selected: item.value === options.value, onPress: options.onChange(item.value),
}))
export const Tabs = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Tab<M>[], panel: (id: string) => OpenTui.NoTextInput<M, R>, visible = items.length) => {
	const current = items.find((item) => item.selected)
	const pos = items.findIndex((item) => item.id === (at.focus.last[at.block] ?? current?.id))
	const { start, end } = windowAround(items.length, Math.max(0, pos), Math.max(1, visible))
	return h.box.style({ flexDirection: "column" }).children(
		h.box.style({ flexDirection: items.some((item) => item.y > 0) ? "column" : "row" }).children(
			...items.slice(start, end).map((item) => actionRow(h, at, item, `${item.selected ? "●" : " "} ${item.label} `))),
		current && h.box.key(`panel:${current.id}`).children(panel(current.id)),
	)
}
