import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { promptOf } from "../chat/Prompt.ts"
import type { PromptSuggestion } from "../domain/Chat.ts"
import { labels } from "../locale/labels.ts"
import { promptSuggestionsLabels } from "../locale/en/promptSuggestions.ts"
import { themeOf, pressFeedback } from "./Theme.ts"

export { promptOf, type PromptSuggestion }
const { t } = labels(promptSuggestionsLabels)
export interface PromptSuggestionsOptions<M> {
	readonly suggestions: ReadonlyArray<PromptSuggestion>
	readonly onSelect: (suggestion: PromptSuggestion) => M
	readonly label?: string | undefined
	readonly variant?: "cards" | "chips" | undefined
	/** @deprecated Use variant. */
	readonly look?: "cards" | "chips" | undefined
}

/** Chips wrap by title. Cards stack on a phone and share a line when the container permits. */
export const PromptSuggestions = <M>(h: Native.H<M>, options: PromptSuggestionsOptions<M>) => {
	const theme = themeOf(h)
	const chips = (options.variant ?? options.look) === "chips"
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label ?? t(h, "promptSuggestions.suggestions"))
		.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm, justifyContent: chips ? "center" : "flex-start" })
		.children(options.suggestions.map((item) => {
			const name = chips || item.detail === undefined ? item.title : `${item.title} ${item.detail}`
			const prompt = promptOf(item)
			return Pressable(h, { onPress: options.onSelect(item), props: pressFeedback({ backgroundColor: theme.color.hover }) })
				.key(item.id).prop("role", "button").prop("accessibilityLabel", name).prop("accessibilityHint", prompt === name ? undefined : prompt)
				.style({ minHeight: theme.density.control, maxWidth: "100%", paddingHorizontal: theme.space.lg, paddingVertical: theme.space.sm,
					borderColor: theme.color.lineStrong, borderWidth: theme.stroke.hairline, backgroundColor: theme.color.panel, justifyContent: "center",
					...(chips ? { borderRadius: theme.corner.pill } : { flexGrow: 1, flexBasis: 224, flexShrink: 1, gap: theme.space.xs, borderRadius: theme.corner.card }),
				}).children(
					h.text.style({ ...theme.type.control, color: theme.color.fg }).children(item.title),
					!chips && item.detail !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(item.detail),
				)
		}))
}
