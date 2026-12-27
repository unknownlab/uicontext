import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"
import { windowAround } from "./tone.ts"

export interface Choice<M> extends Action<M> {
	readonly selected: boolean
	readonly description?: string | undefined
}
export interface RadioOptions<M, V extends string> {
	readonly options: readonly { readonly value: V; readonly label: string; readonly disabled?: boolean | undefined; readonly description?: string | undefined }[]
	readonly value: V | null
	readonly onChange: (value: V) => M
	readonly disabled?: boolean | undefined
}
export const radioItems = <M, V extends string>(options: RadioOptions<M, V>): Choice<M>[] => options.options.map((o, y) => ({
	id: o.value, x: 0, y, label: o.label, disabled: !!(options.disabled || o.disabled), selected: options.value === o.value,
	description: o.description, onPress: options.onChange(o.value),
}))
/** The list can be longer than its viewport. Keep the remembered row visible even at block focus. */
export const RadioGroup = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Choice<M>[], height = items.length) => {
	const saved = items.findIndex((o) => o.id === at.focus.last[at.block])
	const { start, end } = windowAround(items.length, saved < 0 ? Math.max(0, items.findIndex((o) => o.selected)) : saved, Math.max(1, height))
	return h.box.style({ flexDirection: "column" }).children(...items.slice(start, end).map((item) =>
		actionRow(h, at, item, `${item.selected ? "●" : "○"} ${item.label}${item.description ? ` · ${item.description}` : ""}`)))
}
