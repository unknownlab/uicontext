import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { InlineEditLogic, InlineEditMessage as Msg } from "../InlineEdit.core.ts"
import { labels } from "../locale/labels.ts"
import { filterLabels } from "../locale/en/filter.ts"
import { dialogLabels } from "../locale/en/dialog.ts"
import { tableLabels } from "../locale/en/table.ts"
import { inlineEditLabels } from "../locale/en/inlineEdit.ts"
import { Button } from "./Button.ts"
import { fieldRef, focusField } from "./Form.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { InlineEditEvents, InlineEditProps } from "../InlineEdit.core.ts"
const { t } = labels({ ...filterLabels, ...dialogLabels, ...tableLabels, ...inlineEditLabels })
const Host = UiSchema.TaggedEnum({ LaidOutDraft: {} })
type Message = typeof Msg.Type | typeof Host.Type
interface Field {
	readonly id: string
	readonly label: string
	readonly placeholder: string | undefined
	readonly value: string
	readonly onChange: (value: string) => Message
	readonly onSubmit: Message
	readonly onKey: (key: string) => Message | undefined
	readonly inputRef: ReturnType<typeof fieldRef>
}

/** Explicit cancellation must not race a blur caused by pressing the cancel button. */
export const inlineEditor = (button: typeof Button, input: (h: Native.H<Message>, field: Field) => Native.NoTextInput<Message>, waitForLayout = false) => Native.component(InlineEditLogic, {
	message: Host, model: Schema.Struct({ pendingFocus: Schema.Boolean }),
}).make({
	init: () => ({ pendingFocus: false }),
	// Android may not have mounted the new Fabric input when the press command runs.
	// Wait for its first layout, never refocus on a resize or late layout after cancel.
	update: {
		ClickedText: ($) => !$.model.editing ? $.model : waitForLayout ? $.evolve({ pendingFocus: true }) : $.run(focusField("inline", "draft")),
		LaidOutDraft: ($) => $.model.editing && $.model.pendingFocus && !$.props.disabled
			? $.evolve({ pendingFocus: false }).run(focusField("inline", "draft")) : $.model,
	},
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const shown = props.value || props.placeholder || t(h, "table.empty")
		if (!model.editing || props.disabled) return button(h, { label: shown, emphasis: "ghost", size: props.size === "title" ? "md" : "sm",
			disabled: props.disabled, onPress: Msg.ClickedText(), accessibilityLabel: t(h, "inlineEdit.shownEditLabelValue", {
				shown, label: props.label, value: props.value ? "" : t(h, "inlineEdit.empty") }) })
		const save = Msg.PressedKey({ key: "Enter" })
		const cancel = Msg.PressedKey({ key: "Escape" })
		const card = h.view.key("draft").style({ gap: theme.space.xs })
		return (model.pendingFocus ? card.on("layout", Host.LaidOutDraft()) : card).children(
			input(h, { id: props.label, label: props.label, placeholder: props.placeholder, value: model.draft, inputRef: fieldRef("inline", "draft"),
				onChange: (value) => Msg.UpdatedDraft({ value }), onSubmit: save, onKey: (key) => key === "Escape" ? cancel : undefined }),
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				button(h, { label: t(h, "filter.save"), size: "sm", onPress: save }),
				button(h, { label: t(h, "dialog.cancel"), size: "sm", emphasis: "ghost", onPress: cancel })))
	},
})
export const InlineEdit = inlineEditor(Button, (h, field) => TextField(h, { ...field, hideLabel: true, returnKey: "done" }), true)
