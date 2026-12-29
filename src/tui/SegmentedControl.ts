import type { OpenTui } from "@effect/ui-opentui"
import { formatNumber } from "../domain/Format.ts"
import { type Cursor, type Orientation, actionRow, actionStrip, position } from "./Actions.ts"
import type { Choice } from "./RadioGroup.ts"

/** Unlike a toggle group, pressing the current mode cannot clear it. */
export const segmentItems = <M, V extends string>(options: {
	readonly options: readonly { readonly value: V; readonly label: string; readonly disabled?: boolean; readonly count?: number }[]
	readonly value: V
	readonly onChange: (value: V) => M
	readonly orientation?: Orientation
	readonly locale?: string
	readonly disabled?: boolean
	readonly readOnly?: boolean
}): Choice<M>[] => options.options.map((item, index) => {
	const selected = options.value === item.value
	const label = item.count !== undefined && item.count > 0 ? `${item.label} ${formatNumber(item.count, options.locale)}` : item.label
	return { id: item.value, ...position(index, options.orientation), label, selected,
		disabled: !!(options.disabled || options.readOnly || item.disabled), onPress: selected ? undefined : options.onChange(item.value) }
})

export const SegmentedControl = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Choice<M>[], visible?: number) =>
	actionStrip(h, at, items, (item) => actionRow(h, at, item, `${item.selected ? "●" : "○"} ${item.label}`), visible, items.find((item) => item.selected)?.id)
