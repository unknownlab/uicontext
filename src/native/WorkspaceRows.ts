import type * as Native from "@effect/ui-native/Native"
import type { WorkspaceRow } from "../blocks/WorkspaceRows.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

interface Editor<M> {
	id: string
	label: string
	value: string
	onChange: (value: string) => M
	onSubmit?: M | undefined
}
export const workspaceRenderer = (button: typeof Button, input: <M>(h: Native.H<M>, field: Editor<M>) => Native.NoTextInput<M>) =>
	<M>(h: Native.H<M>, title: string, rows: readonly WorkspaceRow<M>[]) => {
		const theme = themeOf(h)
		return h.scroll.prop("accessibilityLabel", title).keyboardShouldPersistTaps("handled").contentContainerStyle({ gap: theme.space.sm, padding: theme.space.md }).children(
			h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(title),
			rows.map(({ id, label, press, disabled, input: field }) => h.view.key(id).children(
				field ? input(h, { id, label, value: field.value, onChange: field.change, onSubmit: field.submit?.() }) :
				press ? button(h, { label, disabled, emphasis: "outline", onPress: press() }) :
				h.text.prop("selectable", true).style({ ...theme.type.body, color: theme.color.fg }).children(label),
				!!field?.error && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(field.error))))
	}
export const WorkspaceRows = workspaceRenderer(Button, TextField)
