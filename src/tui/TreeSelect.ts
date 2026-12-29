import type { OpenTui } from "@effect/ui-opentui"
import { pickTree, treeActions, type TreeSelectProps, treeSummary } from "../TreeSelect.core.ts"
import { treeSelectLabels } from "../locale/en/treeSelect.ts"
import { labels } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

const { t } = labels(treeSelectLabels)
/** Store expansion separately from the query. A single pick asks the owner to close the pane. */
export const treeSelectItems = <M>(props: TreeSelectProps, options: {
	readonly query: string
	readonly expanded: readonly string[]
	readonly onQuery: (query: string) => M
	readonly onExpand: (expanded: readonly string[]) => M
	readonly onChange: (value: readonly string[]) => M
	readonly done: M
}) => {
	const { summary, extra } = treeSummary(props)
	const field: TextFieldOptions<M> = { id: "query", control: true, x: 0, y: 0, value: options.query, label: props.label, onChange: options.onQuery }
	const rows = treeActions(props, options).map((action, i): Action<M> => {
		const { id, _tag } = action.message
		return { id: action.value, x: 0, y: i + 1, label: "description" in action && action.description ? `${action.label} · ${action.description}` : action.label,
			disabled: "disabled" in action && action.disabled, activate: () => _tag === "ClickedRow" ? options.onChange(pickTree(props, id))
				: options.onExpand(options.expanded.includes(id) ? options.expanded.filter((x) => x !== id) : [...options.expanded, id]) }
	})
	const empty = !rows.length
	if (props.multiple && props.value.length) rows.push({ id: "clear", x: 0, y: rows.length + 1, label: "", activate: () => options.onChange([]) })
	rows.push({ id: "done", x: 0, y: rows.length + 1, label: "", onPress: options.done })
	return { field, rows, empty, summary: summary + (extra > 0 ? ` +${extra}` : ""), props, items: [field, ...rows] }
}

export const TreeSelect = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof treeSelectItems<M>>, visible: number) => {
	const { field, rows, summary, props } = list
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		TextField(h, at, { ...field, label: `${props.label}: ${summary || (props.placeholder ?? t(h, "treeSelect.choose"))}`, placeholder: t(h, "treeSelect.search") }),
		list.empty && h.text.style({ fg: tone.muted }).children(t(h, "treeSelect.nothingMatchesQuery", { query: field.value })),
		actionStrip(h, at, rows, (item) => actionRow(h, at, item, item.id === "done" ? t(h, "treeSelect.done")
			: item.id === "clear" ? t(h, "treeSelect.clear") : item.label), visible),
	)
}
