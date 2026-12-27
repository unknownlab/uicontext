import * as Native from "@effect/ui-native/Native"
import { matchOptions, MultiSelectLogic, MultiSelectMessage as Msg } from "../../MultiSelect.core.ts"
import { labels } from "../../locale/labels.ts"
import { multiSelectLabels } from "../../locale/en/multiSelect.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(multiSelectLabels)
export const DesktopMultiSelect = Native.component(MultiSelectLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const remove = (value: string) => Msg.Picked({ selected: props.selected.filter((id) => id !== value) })
		const byValue = new Map(props.options.map((o) => [o.value, o]))
		return h.view.style({ gap: theme.space.xs }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(props.label, props.max !== undefined && ` · ${props.selected.length}/${props.max}`),
			props.selected.length > 0 && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(props.selected.map((value) => {
				const label = byValue.get(value)?.label ?? value
				return DesktopButton(h, { size: "sm", label: props.disabled ? label : `${label} ×`, emphasis: "soft", disabled: props.disabled,
					accessibilityLabel: props.disabled ? label : t(h, "multiSelect.removeLabel", { label }), onPress: remove(value) }).key(value)
			})),
			Choices(h, {
				props: { id: "multi-search", label: props.label, open: model.open, items: model.open ? matchOptions(props.options, model.text) : [],
					selected: props.selected, text: model.text, disabled: !!props.disabled,
					placeholder: props.placeholder ?? t(h, "multiSelect.addLabel", { label: props.label.toLowerCase() }),
					empty: t(h, "multiSelect.nothingMatchesText", { text: model.text.trim() }) },
				onEmit: { Open: () => Msg.RequestedOpenList(), Close: () => Msg.RequestedCloseList(), Change: ({ text }) => Msg.RequestedText({ text }),
					Choose: ({ value }) => props.selected.includes(value) ? remove(value) : Msg.Picked({ selected: [...props.selected, value] }) },
			}),
			props.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(props.description),
			model.error !== null && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(model.error),
		)
	},
})
