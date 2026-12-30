import type { LabelOwner } from "../locale/labels.ts"
import { pickerPane, scoped, type PropertyCommand, type PropertyIntent, type PropertyPane, type PropertyState } from "../keyboard/PropertyControls.ts"
import type { PropertyPickersProps } from "../PropertyPickers.core.ts"
import { Contact, type ContactRow } from "./Contact.ts"
import { dateItems } from "./DatePicker.ts"

export { propertyState, propertyStep, propertyShortcut, PropertyIntent, PropertyState } from "../keyboard/PropertyControls.ts"

/** Read-only rows remain navigable so a short terminal can scroll through them. */
export const paneItems = <A, M>(h: LabelOwner, pane: PropertyPane<A>, send: (action: A | PropertyCommand) => M) => {
	const items: ContactRow<M>[] = []
	let label = pane.label
	if (pane.calendar) {
		const { props, draft } = pane.calendar
		const list = dateItems(h, props, { month: draft.month, draft: draft.text, onMonth: (month) => send({ type: "month", month }),
			onChange: (value) => send({ type: "date", value }), onDraft: (text) => send({ type: "type", text }) })
		label = list.label
		items.push(...list.items)
	}
	const input = pane.input
	if (input) items.push({ id: "input", label, control: true, x: 0, y: 0, value: input.value, error: input.error,
		onChange: (text) => send({ type: "type", text }), onSubmit: input.submit === undefined ? undefined : send(input.submit) })
	for (const row of pane.rows) {
		const action = row.action
		items.push({ id: row.id, x: 0, y: items.length, label: `${row.shortcut ? `[${row.shortcut}] ` : ""}${row.label}`,
			...(action === undefined ? {} : { activate: () => send(action) }) })
	}
	return { label, items }
}
export const propertyItems = <M>(h: LabelOwner, props: PropertyPickersProps, state: PropertyState, send: (intent: PropertyIntent) => M) =>
	paneItems(h, pickerPane(props, state), (command) => send(scoped(state, command)))
export const PropertyPickers = Contact
