import type { OpenTui } from "@effect/ui-opentui"
import { timeChoices, timeLabel, type TimePickerProps } from "../TimePicker.core.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone, windowAround } from "./tone.ts"

export interface TimePickerOptions<M> extends Omit<TimePickerProps, "id" | "name" | "hideLabel"> {
	readonly draft: string
	readonly onDraft: (draft: string) => M
	readonly onChange: (value: string | null) => M
	readonly clearLabel: string
	readonly empty: string
}

/** The editor and the slots share one focus block. Enter while typing submits only a
 * parsed time, never an unrelated suggestion. The owner clears the draft on acceptance. */
export const timeItems = <M>(options: TimePickerOptions<M>) => {
	const { slots, typed, problem } = timeChoices(options, options.draft)
	const disabled = !!options.disabled || !!options.readOnly
	const shown = options.value === null ? "" : timeLabel(options, options.value)
	const field: TextFieldOptions<M> = { id: "time", control: true, x: 0, y: 0, value: disabled ? shown : options.draft,
		label: shown ? `${options.label}: ${shown}` : options.label, placeholder: options.placeholder, disabled, onChange: options.onDraft,
		error: options.error ?? problem ?? undefined, onSubmit: disabled || typed === null ? undefined : options.onChange(typed) }
	const choices: Action<M>[] = []
	if (!disabled) {
		if (!options.required && options.value !== null) choices.push({ id: "clear", x: 0, y: 1, label: options.clearLabel, activate: () => options.onChange(null) })
		for (const slot of slots) choices.push({ id: `at:${slot.value}`, x: 0, y: choices.length + 1,
			label: `${slot.value === options.value ? "●" : "○"} ${slot.label}`, activate: () => options.onChange(slot.value) })
	}
	return { field, choices, items: [field, ...choices], note: disabled || slots.length ? options.description : options.empty }
}

export const TimePicker = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof timeItems<M>>, rows: number) => {
	const index = list.choices.findIndex((row) => row.id === at.focus.last[at.block])
	const { start, end } = windowAround(list.choices.length, Math.max(0, index), Math.max(1, rows))
	return h.box.style({ flexDirection: "column" }).children(TextField(h, at, list.field),
		list.note !== undefined && h.text.style({ fg: tone.muted }).children(list.note),
		...list.choices.slice(start, end).map((item) => actionRow(h, at, item, item.label)))
}
