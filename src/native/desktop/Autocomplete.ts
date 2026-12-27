import * as Native from "@effect/ui-native/Native"
import { AutocompleteLogic, AutocompleteMessage as Msg, matchesText } from "../../Autocomplete.core.ts"
import { labels } from "../../locale/labels.ts"
import { autocompleteLabels } from "../../locale/en/autocomplete.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(autocompleteLabels)
export const DesktopAutocomplete = Native.component(AutocompleteLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const items = !model.open || props.loading ? [] : props.remote ? props.suggestions : props.suggestions.filter((item) => matchesText(item, props.value))
		return h.view.style({ gap: theme.space.xs }).children(
			!props.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(props.label),
			h.view.style({ flexDirection: "row", alignItems: "flex-start", gap: theme.space.xs }).children(
				h.view.style({ flex: 1 }).children(Choices(h, {
					props: { id: "autocomplete-field", label: props.label, open: model.open, items, selected: [], text: props.value,
						...(props.disabled ? { disabled: true } : {}), placeholder: props.placeholder ?? "",
						empty: props.loading ? t(h, "autocomplete.lookingForSuggestions") : props.empty ?? t(h, "autocomplete.noSuggestions") },
					onEmit: { Open: () => Msg.Opened(), Close: () => Msg.Closed(), Change: ({ text }) => Msg.Updated({ value: text, reveal: true }),
						Choose: ({ value }) => Msg.Picked({ id: value }) },
				})),
				!!props.value && !props.disabled && DesktopButton(h, { label: "×", emphasis: "ghost", size: "sm",
					accessibilityLabel: t(h, "autocomplete.clearLabel", { label: props.label.toLowerCase() }), onPress: Msg.Updated({ value: "", reveal: true }) }),
			),
		)
	},
})
