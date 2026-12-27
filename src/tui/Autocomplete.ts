import type { OpenTui } from "@effect/ui-opentui"
import { type AutocompleteProps, matchesText } from "../Autocomplete.core.ts"
import { actionRow, type Action, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone, windowAround } from "./tone.ts"

export interface AutocompleteOptions<M> extends Omit<AutocompleteProps, "name" | "autocomplete" | "hideLabel"> {
	readonly onChange: (value: string) => M
	readonly onSubmit?: M | undefined
	readonly loadingLabel?: string | undefined
}
/** An arbitrary free-text value is valid, including when there are no matches. Arrow keys edit
 * in control mode. Escape then Down leaves the cursor in the same block to choose a suggestion. */
export function autocompleteItems<M>(options: AutocompleteOptions<M>) {
	const field: TextFieldOptions<M> = { id: "query", control: true, x: 0, y: 0, value: options.value, label: options.label,
		disabled: !!options.disabled, onChange: options.onChange, onSubmit: options.onSubmit, placeholder: options.placeholder }
	const shown = options.loading ? [] : options.remote ? options.suggestions : options.suggestions.filter((item) => matchesText(item, options.value))
	const choices = shown.map((item, i): Action<M> => ({ id: `suggest:${item.value}`, x: 0, y: i + 1,
		label: item.description ? `${item.label} · ${item.description}` : item.label, disabled: !!options.disabled, activate: () => options.onChange(item.label) }))
	return { items: [field, ...choices], field, choices, note: options.loading ? options.loadingLabel ?? "Looking…" : options.empty ?? "No suggestions" }
}
export function Autocomplete<M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof autocompleteItems<M>>, rows: number) {
	const index = list.choices.findIndex((row) => row.id === at.focus.last[at.block])
	const { start, end } = windowAround(list.choices.length, Math.max(0, index), Math.max(1, rows))
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(TextField(h, at, list.field),
		list.choices.length === 0 && h.text.style({ fg: tone.muted }).children(list.note),
		...list.choices.slice(start, end).map((row) => actionRow(h, at, row, row.label)))
}
