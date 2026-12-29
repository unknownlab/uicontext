import type { OpenTui } from "@effect/ui-opentui"
import { type SearchListProps, shownOf } from "../SearchList.core.ts"
import { searchLabels } from "../locale/en/search.ts"
import { labels } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

const { t } = labels(searchLabels)
export interface SearchActions<M> {
	readonly query: string
	readonly onQuery: (query: string) => M
	readonly onSelect: (value: string) => M
	readonly disabled?: boolean | undefined
}

/** Keep the filter and committed value separate. Escape leaves editing without committing text. */
export const searchItems = <M>(props: SearchListProps, actions: SearchActions<M>) => {
	const field: TextFieldOptions<M> = { id: "query", control: true, x: 0, y: 0, value: actions.query, label: props.label,
		disabled: !!actions.disabled, placeholder: props.placeholder, onChange: actions.onQuery }
	const rows = shownOf(actions, props).map((item, i): Action<M> => ({ id: `result:${item.value}`, x: 0, y: i + 1,
		label: (props.selected === item.value ? "✓ " : "") + [item.key, item.label, item.detail].filter(Boolean).join(" · "),
		disabled: !!actions.disabled || !!item.disabled, activate: () => actions.onSelect(item.value) }))
	return { field, rows, props, items: [field, ...rows] }
}

export const SearchList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof searchItems<M>>, visible: number) => {
	const { field, rows, props } = list
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		TextField(h, at, { ...field, placeholder: field.placeholder ?? t(h, "search.search") }),
		rows.length === 0 ? h.text.style({ fg: tone.muted }).children(props.empty ?? t(h, "search.noResultsForQuery", { query: field.value }))
			: actionStrip(h, at, rows, (item) => actionRow(h, at, item, item.label), visible, props.selected == null ? undefined : `result:${props.selected}`),
	)
}
