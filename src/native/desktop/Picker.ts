import * as Native from "@effect/ui-native/Native"
import { ComboboxLogic, ComboboxMessage as Msg, matching } from "../../Picker.core.ts"
import { labels } from "../../locale/labels.ts"
import { pickerLabels } from "../../locale/en/picker.ts"
import { GlyphView } from "../Glyph.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(pickerLabels)
export const DesktopCombobox = Native.component(ComboboxLogic).make({
	view: (h, model) => {
		const props = h.props
		const selected = props.options.find((item) => item.value === props.selected) ?? props.empty
		const open = model.open && !props.disabled
		const name = props.name
		const icon = selected.glyph
		const drawn = icon._tag !== "Text" || !!icon.text || icon.icon !== undefined
		return h.view.style({ gap: themeOf(h).space.xs }).children(
			DesktopButton(h, { label: selected.label, accessibilityLabel: `${name}: ${selected.label}`, disabled: props.disabled,
				icon: drawn ? GlyphView(h, icon) : undefined, iconOnly: drawn && (props.iconOnly ?? props.compact),
				onPress: open ? Msg.RequestedClose() : Msg.RequestedOpen() }, { expanded: open }),
			open && Choices(h, {
				props: { id: "picker-search", open, autoFocus: true, label: t(h, "picker.filterName", { name }), readOnly: !!props.readOnly,
					placeholder: t(h, "picker.findAName", { name }), empty: t(h, "picker.noNameMatchesQuery", { name, query: model.query }),
					items: matching(props.options, model.query), text: model.query, selected: props.selected === null ? [] : [props.selected] },
				onEmit: { Open: () => Msg.RequestedOpen(), Close: () => Msg.RequestedClose(), Change: ({ text }) => Msg.RequestedQuery({ query: text }),
					Choose: ({ value }) => Msg.PickedOption({ value }) },
			}),
		)
	},
})
