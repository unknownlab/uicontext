import type { OpenTui } from "@effect/ui-opentui"
import { matchOptions, nextSelected, type MultiSelectProps } from "../MultiSelect.core.ts"
import { type Cursor } from "./Actions.ts"
import { Checkbox, type CheckItem } from "./Checkbox.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone, windowAround } from "./tone.ts"

export { matchOptions, nextSelected, type MultiSelectOption } from "../MultiSelect.core.ts"
export interface MultiSelectOptions<M> extends Omit<MultiSelectProps, "name"> {
	readonly query: string
	readonly onQuery: (query: string) => M
	readonly onChange: (selected: readonly string[]) => M
	readonly onRefuse: (reason: string) => M
	readonly error?: string | undefined
	readonly onSubmit?: M | undefined
	readonly empty?: string | undefined
}

/** A persistent filter, not a popup. Editing and selection use different focus levels. Feed
 * `items` to the owning block; a removed result can't receive a stale Enter. */
export const multiItems = <M>(options: MultiSelectOptions<M>) => {
	const filter: TextFieldOptions<M> = { id: "filter", x: 0, y: 0, label: options.label, control: true, disabled: !!options.disabled,
		value: options.query, placeholder: options.placeholder, onChange: options.onQuery, onSubmit: options.onSubmit, error: options.error }
	const selected = new Set(options.selected)
	const choices = matchOptions(options.options, options.query).map((option, i): CheckItem<M> => {
		const value = option.value
		const checked = selected.has(value)
		const disabled = !!(options.disabled || option.disabled)
		// Validate once on activation, not once per candidate on every keystroke.
		const activate = () => {
			const next = nextSelected(options, checked ? options.selected.filter((v) => v !== value) : [...options.selected, value])
			return next.error === null ? options.onChange(next.selected) : options.onRefuse(next.error)
		}
		return { id: `choice:${value}`, label: option.label, description: option.description, x: 0, y: i + 1, checked, disabled, activate }
	})
	return { filter, choices, items: [filter, ...choices], options }
}
export const MultiSelect = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof multiItems<M>>, height: number) => {
	const { choices, filter, options } = list
	const index = choices.findIndex((row) => row.id === at.focus.last[at.block])
	const { start, end } = windowAround(choices.length, Math.max(0, index), Math.max(1, height))
	const count = options.max === undefined ? String(options.selected.length) : `${options.selected.length}/${options.max}`
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		TextField(h, at, filter),
		h.text.style({ fg: tone.muted, wrapMode: "none", truncate: true }).children(`${count}  ${options.description ?? ""}`),
		choices.length === 0 && h.text.style({ fg: tone.muted }).children(options.empty ?? "No matches"),
		...choices.slice(start, end).map((row) => Checkbox(h, at, row)),
	)
}
