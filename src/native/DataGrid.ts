import type * as Native from "@effect/ui-native/Native"
import type { DataGridProps } from "../DataGrid.core.ts"
import { recordControls, type RecordControl, type RecordIntent, type RecordSource, type RecordState } from "../RecordControls.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { recordState, recordStep } from "../RecordControls.ts"
export interface RecordOptions<M> {
	readonly state: RecordState
	readonly send: (action: RecordIntent) => M
}
interface Editor<M> {
	id: string
	label: string
	value: string
	onChange: (value: string) => M
	onSubmit: M
	autoFocus: true
}
export const recordEditor = (button: typeof Button, input: <M>(h: Native.H<M>, field: Editor<M>) => Native.NoTextInput<M>) =>
	<M>(h: Native.H<M>, source: RecordSource, options: RecordOptions<M>) => {
		const props = source.props
		const { send, state } = options
		const theme = themeOf(h)
		const controls = recordControls(source, state)
		const rows: RecordControl[][] = []
		for (const control of controls) {
			const previous = rows.at(-1)
			if (control.row !== undefined && control.row === previous?.[0]?.row) previous.push(control)
			else rows.push([control])
		}
		const compact = source.kind === "grid" && source.props.density === "compact"
		const cell = (control: RecordControl) => {
			const { action, label, input: draft } = control
			if (draft) return h.view.key(control.id).children(input(h, { label, id: control.id, value: draft.value, autoFocus: true,
				onChange: (text) => send({ type: "type", ...draft.cell, text }), onSubmit: send({ type: "commit", ...draft.cell }) }),
				!!draft.error && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(draft.error))
			return h.view.key(control.id).style(control.width === undefined ? {} : { width: control.width, justifyContent: "center" }).children(
				action ? button(h, { label, size: compact ? "sm" : "md", emphasis: "ghost", onPress: send(action),
					accessibilityLabel: control.row ? `${control.row}: ${label}` : label }) : h.text.style({ ...theme.type.body, color: theme.color.fg }).children(label))
		}
		return h.view.prop("role", "group").prop("accessibilityLabel", props.label).style({ minHeight: 0, flexShrink: 1, gap: theme.space.sm }).children(
			h.text.style({ ...theme.type.section, color: theme.color.fg }).children(props.label),
			h.scroll.keyboardShouldPersistTaps("handled").style({ flexShrink: 1 }).children(
				h.scroll.horizontal(true).keyboardShouldPersistTaps("handled").children(h.view.style({ gap: theme.space.xs }).children(rows.map((row) => {
					const first = row[0]
					if (!first) return null
					if (first.row === undefined) return cell(first)
					const focused = source.kind === "grid" && source.props.focusRecord === first.row
					return h.view.key(`row:${first.row}`).prop("testID", `row:${first.row}`).style({ flexDirection: "row", minHeight: props.rowHeight ?? (compact ? 36 : 48),
						backgroundColor: focused || state.selected.includes(first.row) ? theme.color.selected : theme.color.panel, borderBottomWidth: theme.stroke.hairline,
						borderColor: theme.color.line }).children(row.map(cell))
				})))))
	}
const nativeRecords = recordEditor(Button, TextField)
export const DataGrid = <M>(h: Native.H<M>, props: DataGridProps, options: RecordOptions<M>) => nativeRecords(h, { kind: "grid", props }, options)
