import * as Native from "@effect/ui-native/Native"
import { matchOptions, MultiSelectLogic, MultiSelectMessage as Msg } from "../MultiSelect.core.ts"
import { labels } from "../locale/labels.ts"
import { multiSelectLabels } from "../locale/en/multiSelect.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { GlyphView } from "./Glyph.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { Sheet } from "./Sheet.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { MultiSelectProps, MultiSelectOption, MultiSelectEvents } from "../MultiSelect.core.ts"
const { t } = labels(multiSelectLabels)

/** Picks are applied immediately. The sheet stays up for the next pick, and a limit refusal is
 * visible inside the modal as well as below the field when dismissed. */
export const MultiSelect = Native.component(MultiSelectLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const selected = props.selected
		const label = props.label
		const options = props.options
		const open = model.open && !props.disabled
		const byValue = new Map(options.map((item) => [item.value, item]))
		const matches = open ? matchOptions(options, model.text) : []
		const add = props.placeholder ?? t(h, "multiSelect.addLabel", { label: label.toLowerCase() })
		const remove = (value: string) => Msg.Picked({ selected: selected.filter((item) => item !== value) })
		const count = props.max === undefined ? undefined : `${selected.length} of ${props.max}`
		const hint = model.error ?? props.description
		return h.view.style({ gap: theme.space.xs }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label, count && ` · ${count}`),
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				selected.map((value) => {
					const option = byValue.get(value)
					const name = option?.label ?? value
					return Button(h, {
						label: props.disabled ? name : `${name} ×`, emphasis: "soft", disabled: props.disabled, size: "sm",
						accessibilityLabel: props.disabled ? name : t(h, "multiSelect.removeLabel", { label: name }),
						icon: option?.glyph && GlyphView(h, option.glyph), onPress: remove(value),
					}).key(`chip:${value}`)
				}),
				Button(h, { label: add, accessibilityLabel: `${label}: ${add}`, disabled: props.disabled, onPress: Msg.RequestedOpenList() }, { expanded: open }),
			),
			hint && !open ? InlineNotice(h, { text: hint, tone: model.error ? "danger" : "neutral" }) : null,
			open && Sheet(h, {
				open, title: label, preferredHeight: 480,
				onOpenChange: (next) => next ? undefined : Msg.RequestedCloseList(),
				toolbar: TextField(h, { label, hideLabel: true, testID: "multi-search", value: model.text, placeholder: add,
					autoCapitalize: "none", autoCorrect: false, error: model.error ?? undefined, description: count,
					onChange: (text) => Msg.RequestedText({ text }),
				}),
				children: matches.length === 0 ? InlineNotice(h, { text: t(h, "multiSelect.nothingMatchesText", { text: model.text.trim() }) })
					: h.view.children(matches.map((item) => h.view.key(item.value).style({ flexDirection: "row", alignItems: "center", gap: theme.space.sm }).children(
						item.glyph && GlyphView(h, item.glyph),
						h.view.style({ flex: 1 }).children(Checkbox(h, {
							label: item.label, checked: selected.includes(item.value), disabled: item.disabled, description: item.description,
							onToggle: (on) => on ? Msg.Picked({ selected: [...selected, item.value] }) : remove(item.value),
						})),
					))),
			}),
		)
	},
})
