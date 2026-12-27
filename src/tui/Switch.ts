import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export interface SwitchItem<M> extends Action<M> {
	readonly checked: boolean
	readonly states?: readonly [off: string, on: string]
}
export const switchItem = <M>(options: SwitchItem<M> & { readonly onToggle: (checked: boolean) => M }) => ({
	...options, onPress: options.onToggle(!options.checked),
})
export const Switch = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: SwitchItem<M>) => {
	const [off, on] = item.states ?? ["Off", "On"]
	return actionRow(h, at, item, `${item.checked ? `─● ${on}` : `○─ ${off}`}  ${item.label}`)
}
