import type { OpenTui } from "@effect/ui-opentui"
import { type ComboboxProps, matching } from "../Picker.core.ts"
import type { Action, Cursor } from "./Actions.ts"
import { type SearchActions, searchItems, SearchList } from "./SearchList.ts"

/** Mount in the picker's block. Read-only choices remain navigable for inspection. */
export const comboboxItems = <M>(props: ComboboxProps, actions: SearchActions<M>) => {
	const current = props.options.find((item) => item.value === props.selected) ?? props.empty
	const list = searchItems({ label: `${props.name}: ${current.label}`, selected: props.selected, filter: "none",
		items: matching(props.options, actions.query) }, { ...actions, disabled: props.disabled })
	const rows = list.rows.map((row): Action<M> => {
		if (!props.readOnly && (props.selected === null || row.id !== `result:${props.selected}`)) return row
		const { activate: _pick, ...rest } = row
		return rest
	})
	return { ...list, rows, items: [list.field, ...rows] }
}

export const Combobox = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof comboboxItems<M>>, visible: number) =>
	SearchList(h, at, list, visible)
