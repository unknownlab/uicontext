import type { OpenTui } from "@effect/ui-opentui"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

export interface ContactPicker<M> {
	readonly field: "country" | "region" | null
	readonly query: string
	readonly edit: (field: "country" | "region" | null, query: string) => M
}
export type ContactRow<M> = Action<M> | TextFieldOptions<M>
export const contactChoices = <M>(picker: ContactPicker<M>, label: string, choices: readonly { value: string; label: string }[],
	selected: string, choose: (value: string) => M): ContactRow<M>[] => {
	const query = picker.query.trim().toLocaleLowerCase()
	const rows: ContactRow<M>[] = [{ id: "filter", x: 0, y: 0, control: true, label, value: picker.query,
		onChange: (text: string) => picker.edit(picker.field, text) }, { id: "back", label: `← ${label}`, x: 0, y: 1, activate: () => picker.edit(null, "") }]
	for (const item of choices) if (`${item.value} ${item.label}`.toLocaleLowerCase().includes(query)) {
		rows.push({ id: `choice:${item.value}`, x: 0, y: rows.length, label: `${selected === item.value ? "✓ " : ""}${item.label}`, activate: () => choose(item.value) })
	}
	return rows
}

/** Each visible row may contain a three-line text control and one validation line. */
export const Contact = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: { label: string; items: readonly ContactRow<M>[]; preview?: string }, height: number) => {
	const fields = list.items.filter((item) => item.control).length
	const visible = Math.max(1, Math.max(Math.floor((height - 2) / 4), height - 2 - 3 * fields))
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted, wrapMode: "none", truncate: true }).children(list.label),
		list.items.length === 1 && list.items[0] && "onChange" in list.items[0] ? TextField(h, at, list.items[0]) : actionStrip(h, at, list.items, (item) => "onChange" in item ? TextField(h, at, item) : actionRow(h, at, item, item.label), visible),
		!!list.preview && h.text.style({ fg: tone.muted, wrapMode: "none", truncate: true }).children(list.preview))
}
