import * as Native from "@effect/ui-native/Native"
import { CREATE, shownOf, TagInputLogic, TagInputMessage as Msg } from "../../TagInput.core.ts"
import { labels } from "../../locale/labels.ts"
import { tagInputLabels } from "../../locale/en/tagInput.ts"
import { themeOf } from "../Theme.ts"
import { DesktopChip } from "./Chip.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(tagInputLabels)
export const DesktopTagInput = Native.component(TagInputLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const full = props.max !== undefined && props.tags.length >= props.max
		const items = shownOf(props, model.text).map(({ label, value }) => ({ value, label: value.startsWith(CREATE) ? t(h, "tagInput.addLabel", { label }) : label }))
		const hint = model.error ?? props.description
		return h.view.style({ gap: theme.space.xs }).children(
			h.view.prop("role", "list").prop("accessibilityLabel", props.label).style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				props.tags.map((tag) => DesktopChip(h, { label: tag, onRemove: Msg.Removed({ tag }), disabled: props.disabled }).key(tag))),
			Choices(h, { props: { id: props.name ?? props.label, label: props.label, placeholder: props.placeholder, text: model.text,
				open: items.length > 0 && !full, disabled: !!props.disabled || full, items, selected: [], empty: "", typed: items[0]?.value ?? null },
				onEmit: { Open: () => undefined, Close: () => Msg.Typed({ text: "" }), Change: ({ text }) => Msg.Typed({ text }), Choose: ({ value }) => Msg.Picked({ value }) } }),
			!!hint && h.text.prop("role", model.error ? "alert" : "none").style({ ...theme.type.meta, color: model.error ? theme.color.danger : theme.color.muted }).children(hint))
	},
})
