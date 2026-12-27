import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export interface CheckItem<M> extends Action<M> {
	readonly checked: boolean
	readonly indeterminate?: boolean | undefined
	readonly description?: string | undefined
}
export const checkboxItem = <M>(options: CheckItem<M> & { readonly onToggle: (checked: boolean) => M }) => ({
	...options, onPress: options.onToggle(options.indeterminate === true || !options.checked),
})
export const Checkbox = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: CheckItem<M>) => {
	const mark = item.indeterminate ? "−" : item.checked ? "✓" : " "
	return actionRow(h, at, item, `[${mark}] ${item.label}${item.description ? ` · ${item.description}` : ""}`)
}
