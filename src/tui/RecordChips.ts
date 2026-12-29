import { choicesOf, NONE } from "../InlineCreate.core.ts"
import type { Property } from "../domain/Record.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { inlineCreateLabels } from "../locale/en/inlineCreate.ts"
import type { Action } from "./Actions.ts"

const { t } = labels(inlineCreateLabels)

/** Expand the radio choices into the pane's windowed rows. A translated label need not be unique. */
export const chipItems = <M>(h: LabelOwner, fields: readonly Property[] | undefined, values: Readonly<Record<string, string | null>>,
	y: number, pick: (key: string, value: string) => M, disabled = false): Action<M>[] => {
	const items: Action<M>[] = []
	for (const field of fields ?? []) {
		for (const { value, label } of choicesOf(field)) {
			const checked = (values[field.key] ?? NONE) === value
			items.push({ id: `choice:${JSON.stringify([field.key, value])}`, x: 0, y: y + items.length, disabled,
				label: `${checked ? "◉" : "○"} ${t(h, "inlineCreate.chip", { field: field.label, value: label })}`,
				activate: () => pick(field.key, value) })
		}
	}
	return items
}
