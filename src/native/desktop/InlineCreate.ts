import * as Native from "@effect/ui-native/Native"
import { InlineCreateLogic, InlineCreateMessage as Msg, isOpen, refusal, valuesOf } from "../../InlineCreate.core.ts"
import { dialogLabels } from "../../locale/en/dialog.ts"
import { inlineCreateLabels } from "../../locale/en/inlineCreate.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { recordChips } from "./RecordChips.ts"
import { editor, focusEditor } from "./Reveal.ts"
import { DesktopField } from "./TextField.ts"

export { InlineCreateEvents, InlineCreateProps } from "../../InlineCreate.core.ts"
const { t } = labels({ ...inlineCreateLabels, ...dialogLabels })

/** Enter starts the next record. Offer create-and-close explicitly: Fabric's submit carries no modifiers. */
export const DesktopInlineCreate = Native.component(InlineCreateLogic).make({
	update: {
		ClickedAdd: ($) => $.run(focusEditor.make({})),
		ClickedEditAgain: ($) => isOpen($.props, $.model) ? $.run(focusEditor.make({})) : $.model,
		Submitted: ($) => isOpen($.props, $.model) ? $.run(focusEditor.make({})) : $.model,
	},
	view: (h, model) => {
		const props = h.props
		const { type, color, space } = themeOf(h)
		const failed = refusal(props, model)
		const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.sm } as const
		const alert = failed && h.view.key("refused").style(row).children(
			h.text.prop("role", "alert").style({ ...type.body, color: color.danger }).children(failed.reason),
			DesktopButton(h, { label: t(h, "inlineCreate.editAgain"), onPress: Msg.ClickedEditAgain({ request: failed.request }) }))
		const id = `inline-create-${props.id}`
		if (!isOpen(props, model)) return h.view.style(row).children(
			DesktopButton(h, { label: props.label, testID: id, onPress: Msg.ClickedAdd() }), alert)
		const next = Msg.Submitted({ close: false })
		const cancel = Msg.ClickedCancel()
		const onKey = (key: string) => key === "Escape" ? cancel : undefined
		const blank = !model.title.trim()
		return h.view.prop("role", "group").prop("accessibilityLabel", props.label).style({ gap: space.sm }).children(
			DesktopField(h, { id: `${id}-title`, label: t(h, "inlineCreate.title"), placeholder: props.placeholder ?? t(h, "inlineCreate.title"),
				value: model.title, onChange: (title) => Msg.ChangedTitle({ title }), onSubmit: next, onKey, autoFocus: props.open }).ref(editor),
			props.describe && DesktopField(h, { id: `${id}-description`, label: t(h, "inlineCreate.description"), placeholder: t(h, "inlineCreate.addDescription"),
				value: model.description, onChange: (description) => Msg.ChangedDescription({ description }), onKey }).prop("multiline", true),
			recordChips(h, t(h, "inlineCreate.fields"), props.fields, valuesOf(props, model), (key, value) => Msg.PickedValue({ key, value })),
			h.view.style(row).children(
				DesktopButton(h, { label: t(h, props.open ? "inlineCreate.create" : "dialog.createAndKeepOpen"), testID: `${id}-next`, disabled: blank, tone: "primary", onPress: next }),
				!props.open && DesktopButton(h, { label: t(h, "inlineCreate.create"), testID: `${id}-create`, disabled: blank, onPress: Msg.Submitted({ close: true }) }),
				!props.open && DesktopButton(h, { label: t(h, model.seq > 0 && blank ? "inlineCreate.done" : "inlineCreate.cancel"), emphasis: "ghost", onPress: cancel })),
			alert)
	},
})
