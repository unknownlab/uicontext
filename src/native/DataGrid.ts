import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { localeSource } from "../locale/key.ts"
import { fieldRef, focusField } from "./Form.ts"
import type { DataGridProps } from "../DataGrid.core.ts"
import { recordControls, type RecordControl, type RecordIntent, type RecordSource, type RecordState } from "../RecordControls.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf, themeSource } from "./Theme.ts"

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
	hideLabel: true
	onKey: (key: string) => M | undefined
	inputRef: ReturnType<typeof fieldRef>
	testID: string
}
const changes = { Changed: { text: Schema.String }, Submitted: {}, Canceled: {} }
const Edit = UiSchema.TaggedEnum(changes)
const Msg = UiSchema.TaggedEnum({ ...changes, Mounted: {} })
const focus = focusField("record", "draft")

/** Each cell owns one scoped ref for the lifetime of the draft, not for each keystroke.
 * Fabric on touch needs the first layout. GPUI can focus the input at mount. */
export const recordEditor = (button: typeof Button, input: <M>(h: Native.H<M>, field: Editor<M>) => Native.NoTextInput<M>, waitForLayout = true) => {
	const Draft = Native.component({
		name: "RecordCellDraft", props: Schema.Struct({ label: Schema.String, value: Schema.String }),
		reads: { theme: themeSource, locale: localeSource }, model: Schema.Boolean, events: Edit,
		message: Msg,
	}).make({
		init: ($) => waitForLayout ? true : $.set(false).run(focus),
		update: ($, message) => message._tag === "Mounted" ? $.model ? $.set(false).run(focus) : $.model : $.emit(message),
		view: (h, waiting) => (waiting ? h.view.on("layout", Msg.Mounted()) : h.view).children(input(h, {
			label: h.props.label, value: h.props.value, id: "draft", testID: "draft", inputRef: fieldRef("record", "draft"),
			autoFocus: true, hideLabel: true,
			onChange: (text) => Edit.Changed({ text }), onSubmit: Edit.Submitted(), onKey: (key) => key === "Escape" ? Edit.Canceled() : undefined,
		})),
	})
	return <M>(h: Native.H<M>, source: RecordSource, options: RecordOptions<M>) => {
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
			if (draft) return h.view.key(control.id).style({ gap: theme.space.xs }).children(
				h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
				Draft(h, { key: JSON.stringify([draft.cell.item, draft.cell.key]), props: { label, value: draft.value }, onEmit: {
					Changed: ({ text }) => send({ type: "type", ...draft.cell, text }), Submitted: () => send({ type: "commit", ...draft.cell }),
					Canceled: () => send({ type: "cancel" }),
				} }),
				!!draft.error && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(draft.error))
			return h.view.key(control.id).style(control.width === undefined ? {} : { width: control.width, justifyContent: "center" }).children(
				action ? button(h, { label, size: compact ? "sm" : "md", emphasis: "ghost", onPress: send(action),
					accessibilityLabel: control.row ? `${control.row}: ${label}` : label }) : h.text.style({ ...theme.type.body, color: theme.color.fg }).children(label))
		}
		return h.view.prop("role", "group").prop("accessibilityLabel", props.label).style({ minHeight: 0, flexShrink: 1, gap: theme.space.sm }).children(
			h.text.style({ ...theme.type.section, color: theme.color.fg }).children(props.label),
			// The editor fits the pane, not a content-sized strip at the grid's last scroll offset.
			state.draft !== null ? h.scroll.key("edit").keyboardShouldPersistTaps("handled").style({ flexShrink: 1 })
				.contentContainerStyle({ gap: theme.space.sm }).children(controls.map(cell)) :
			h.scroll.key("rows").keyboardShouldPersistTaps("handled").style({ flexShrink: 1 }).children(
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
}
const nativeRecords = recordEditor(Button, TextField)
export const DataGrid = <M>(h: Native.H<M>, props: DataGridProps, options: RecordOptions<M>) => nativeRecords(h, { kind: "grid", props }, options)
