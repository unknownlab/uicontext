import type { OpenTui } from "@effect/ui-opentui"
import type { PromptSuggestion } from "../domain/Chat.ts"
import { type Action, type Cursor, actionRow } from "./Actions.ts"
import { windowAround } from "./tone.ts"

export { promptOf } from "../chat/Prompt.ts"
export type { PromptSuggestion }
export const promptItems = <M>(suggestions: readonly PromptSuggestion[], onSelect: (suggestion: PromptSuggestion) => M): Action<M>[] =>
	suggestions.map((item, y) => ({ id: item.id, x: 0, y, label: item.detail ? `${item.title} · ${item.detail}` : item.title, onPress: onSelect(item) }))
export const PromptSuggestions = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Action<M>[], height = items.length) => {
	const index = items.findIndex((item) => item.id === at.focus.last[at.block])
	const { start, end } = windowAround(items.length, Math.max(0, index), Math.max(1, height))
	return h.box.style({ flexDirection: "column" }).children(
		...items.slice(start, end).map((item) => actionRow(h, at, item, `↗ ${item.label}`)),
	)
}
