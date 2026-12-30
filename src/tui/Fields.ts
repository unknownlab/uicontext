import type { OpenTui } from "@effect/ui-opentui"
import { ratingMax, valueKind } from "../domain/RecordQuery.ts"
import { fieldRows, type FieldOptions } from "../keyboard/FieldRows.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { actionRow, actionStrip, type Action, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export { currentFieldAction, type FieldAction, type FieldOptions } from "../keyboard/FieldRows.ts"

/** A value selects for inspection; only its separate command runs the cell action. */
export const fieldItems = <M>(h: LabelOwner, options: FieldOptions<M>) => {
	const items: (Action<M> & { detail: string; failed: boolean })[] = []
	for (const { id, field, value, text, hint, trigger, failed } of fieldRows(h, options)) {
		const kind = valueKind(field)
		const max = ratingMax(field)
		const stars = typeof value === "number" ? Math.max(0, Math.min(max, Math.round(value))) : 0
		const mark = kind === "checkbox" ? (value ? "[x] " : "[ ] ") : kind === "relation" ? "↗ " : kind === "attachment" ? "File · " : ""
		const words = kind === "rating" && typeof value === "number" ? "★".repeat(stars) + "☆".repeat(max - stars) : mark + text
		const detail = [text, hint].filter(Boolean).join(" · ")
		items.push({ id, label: `${field.label}: ${words}`, detail, failed, x: 0, y: items.length })
		if (trigger) items.push({ id: `${id}:${trigger.id}`, label: `  ${trigger.label} · ${field.label}`, detail, failed, x: 0, y: items.length, activate: trigger.activate })
	}
	return { label: options.item.title, items }
}
export const FieldRows = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof fieldItems<M>>, height: number) => {
	const current = list.items.find((row) => row.id === at.focus.last[at.block]) ?? list.items[0]
	const lines = current ? Math.max(0, Math.min(4, Math.floor(height / 2))) : 0
	const title = height >= 4
	return h.box.style({ flexDirection: "column", minHeight: 0, overflow: "hidden" }).children(
		title && h.text.style({ height: 1, fg: tone.muted, wrapMode: "none", truncate: true }).children(list.label),
		actionStrip(h, at, list.items, (row) => actionRow(h, at, row, row.label), Math.max(1, height - lines - (title ? 1 : 0))),
		current && lines > 0 && h.text.style({ maxHeight: lines, wrapMode: "char", fg: current.failed ? tone.danger : tone.muted }).children(current.detail))
}
