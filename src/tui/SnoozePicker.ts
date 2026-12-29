import type { OpenTui } from "@effect/ui-opentui"
import { snoozeChoices, type SnoozeOptions } from "../SnoozePicker.core.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"

/** An unrecognized phrase never falls through to the first preset on submit. */
export const snoozeItems = <M>(owner: LabelOwner, options: SnoozeOptions<M>) => {
	const { rows, pick, label, placeholder, error } = snoozeChoices(owner, options)
	const editor: TextFieldOptions<M> = { id: "when", control: true, x: 0, y: 0, label: options.subject ? `${options.subject} · ${label}` : label,
		value: options.text, placeholder, error, onChange: options.onText, onSubmit: pick === null ? undefined : options.onChange(pick) }
	const choices = rows.map((row, i): Action<M> => ({ id: row.key, x: 0, y: i + 1, label: `${row.label} · ${row.when}`, activate: () => options.onChange(row.until) }))
	return { editor, choices, items: [editor, ...choices] }
}

export const SnoozePicker = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof snoozeItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(TextField(h, at, list.editor),
		actionStrip(h, at, list.choices, (item) => actionRow(h, at, item, item.label), visible))
