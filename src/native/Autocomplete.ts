import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { AutocompleteLogic, AutocompleteMessage as Msg, matchesText } from "../Autocomplete.core.ts"
import { labels } from "../locale/labels.ts"
import { autocompleteLabels } from "../locale/en/autocomplete.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { pressFeedback, themeOf } from "./Theme.ts"

export { AutocompleteEvents, AutocompleteProps, AutocompleteSuggestion } from "../Autocomplete.core.ts"
const { t } = labels(autocompleteLabels)

/** A free text editor, not a selection-only picker. Keep it mounted while results change. Use
 * keyboardShouldPersistTaps("handled") on the surrounding form so one tap picks a suggestion. */
export const Autocomplete = Native.component(AutocompleteLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const open = model.open && !props.disabled
		const shown = !open || props.loading ? [] : props.remote ? props.suggestions : props.suggestions.filter((item) => matchesText(item, props.value))
		const note = props.loading ? t(h, "autocomplete.lookingForSuggestions") : props.empty ?? t(h, "autocomplete.noSuggestions")
		return h.view.style({ gap: theme.space.xs }).children(
			h.view.style({ flexDirection: "row", alignItems: "flex-end", gap: theme.space.xs }).children(
				h.view.style({ flex: 1 }).children(TextField(h, { key: "editor", label: props.label, hideLabel: props.hideLabel, value: props.value,
					testID: "autocomplete-field", disabled: props.disabled, placeholder: props.placeholder, autoCorrect: false,
					onFocus: Msg.Opened(), onSubmit: Msg.Closed(), onBlur: Msg.Closed(), onChange: (value) => Msg.Updated({ value, reveal: true }) })),
				!!props.value && !props.disabled && Button(h, { label: "×", accessibilityLabel: t(h, "autocomplete.clearLabel", { label: props.label.toLowerCase() }),
					emphasis: "ghost", size: "sm", onPress: Msg.Updated({ value: "", reveal: true }) }),
			),
			open && (shown.length === 0 ? h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted }).children(note)
				: h.scroll.keyboardShouldPersistTaps("handled").prop("nestedScrollEnabled", true).style({ maxHeight: theme.density.row * 5, backgroundColor: theme.color.panel, borderRadius: theme.corner.control }).children(
					shown.map(({ label, value, description }) => Pressable(h, { onPress: Msg.Picked({ id: value }), props: pressFeedback({ backgroundColor: theme.color.hover }) })
						.key(value).prop("role", "button").prop("accessibilityLabel", label).prop("accessibilityHint", description)
						.style({ minHeight: theme.density.row, justifyContent: "center", paddingHorizontal: theme.space.md, paddingVertical: theme.space.sm })
						.children(h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
							description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(description))),
				)),
		)
	},
})
