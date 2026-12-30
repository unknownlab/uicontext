import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { pickerPane, scoped, type PropertyCommand, type PropertyIntent, type PropertyPane, type PropertyState } from "../../keyboard/PropertyControls.ts"
import type { PropertyPickersProps } from "../../PropertyPickers.core.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { Choices } from "./Choices.ts"
import { editor, focusEditor } from "./Reveal.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopDatePicker } from "./DatePicker.ts"
import { DesktopField } from "./TextField.ts"

export { propertyState, propertyStep, propertyShortcut, PropertyIntent, PropertyState } from "../../keyboard/PropertyControls.ts"

const Input = UiSchema.TaggedEnum({ Changed: { text: Schema.String }, Submitted: {}, Canceled: {} })
const Draft = Native.component({
	name: "DesktopPropertyDraft", reads: { theme: themeSource }, model: Schema.Null, message: Input, events: Input,
	props: Schema.Struct({ id: Schema.String, label: Schema.String, value: Schema.String, invalid: Schema.Boolean }),
}).make({
	init: ($) => $.set(null).run(focusEditor.make({})),
	update: ($, message) => $.emit(message),
	view: (h) => DesktopField(h, { ...h.props, onChange: (text) => Input.Changed({ text }), onSubmit: Input.Submitted(),
		onKey: (key) => key === "Escape" ? Input.Canceled() : undefined }).ref(editor),
})

/** Put this in the owner's scroll surface; the editor replaces the rows at the top. */
export const desktopPane = <A, M>(h: Native.H<M>, pane: PropertyPane<A>, state: PropertyState, send: (action: A | PropertyCommand) => M) => {
	const { type, color, space } = themeOf(h)
	const { calendar, input } = pane
	const id = `${state.owner}:${state.draft?.session ?? "fields"}`
	return h.view.key(id).prop("role", "group").prop("accessibilityLabel", pane.label).style({ minWidth: 0, gap: space.sm }).children(
		h.text.style({ ...type.control, color: color.fg }).children(pane.label),
		calendar && DesktopDatePicker(h, { key: id, props: { ...calendar.props, id }, onEmit: {
			RequestedChange: ({ value }) => send({ type: "date", value }), RequestedClose: () => send({ type: "cancel" }),
		} }),
		input && (pane.menu ? Choices(h, { key: id, props: { id: `editor:${id}`, label: pane.label, autoFocus: true, open: true,
			text: input.value, empty: "No matches", selected: [], typed: input.submit ? pane.rows[0]?.id : null,
			items: pane.rows.filter((row) => row.id !== "cancel" && row.action !== undefined).map(({ id, label }) => ({ value: id, label })) },
			onEmit: { Open: () => undefined, Close: () => send({ type: "cancel" }), Change: ({ text }) => send({ type: "type", text }),
				Choose: ({ value }) => {
					const action = pane.rows.find((row) => row.id === value)?.action
					return action === undefined ? undefined : send(action)
				} },
		}) : Draft(h, { key: id, props: { id: `editor:${id}`, label: pane.label, value: input.value, invalid: !!input.error },
			onEmit: { Changed: ({ text }) => send({ type: "type", text }), Submitted: () => input.submit === undefined ? undefined : send(input.submit), Canceled: () => send({ type: "cancel" }) } })),
		!!input?.error && h.text.style({ ...type.meta, color: color.danger }).children(input.error),
		h.view.style({ gap: space.xs, ...(pane.chips ? { flexDirection: "row", flexWrap: "wrap" } as const : {}) }).children(
			pane.rows.filter((row) => !pane.menu || row.id === "cancel").map((row) => row.action === undefined
				? h.text.key(row.id).style({ ...type.control, color: row.danger ? color.danger : color.muted }).children(row.label)
				: DesktopButton(h, { label: row.shortcut ? `${row.label}  [${row.shortcut}]` : row.label, testID: row.id,
					emphasis: pane.chips ? "outline" : "ghost", tone: row.danger ? "danger" : "neutral", onPress: send(row.action) }).key(row.id).style({ maxWidth: "100%" }))),
	)
}
export const DesktopPropertyPickers = <M>(h: Native.H<M>, props: PropertyPickersProps, state: PropertyState, send: (intent: PropertyIntent) => M) =>
	desktopPane(h, pickerPane(props, state), state, (command) => send(scoped(state, command)))
