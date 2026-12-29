import type { DataGridProps } from "../DataGrid.core.ts"
import { recordControls, type RecordIntent, type RecordSource, type RecordState } from "../RecordControls.ts"
import { Contact, type ContactRow } from "./Contact.ts"

export { recordState, recordStep } from "../RecordControls.ts"
export const recordItems = <M>(source: RecordSource, state: RecordState, send: (intent: RecordIntent) => M) => {
	let previous: string | undefined
	let y = -1
	let x = 0
	const items: ContactRow<M>[] = recordControls(source, state).map((control) => {
		const { id, row, action, input } = control
		if (row !== undefined && previous === row) x++
		else { y++; x = 0 }
		previous = row
		const label = row === undefined ? control.label : `${row} · ${control.label}`
		if (input) return { id, label, x, y, control: true, value: input.value, error: input.error,
			onChange: (text: string) => send({ type: "type", ...input.cell, text }), onSubmit: send({ type: "commit", ...input.cell }) }
		return action ? { id, label, x, y, activate: () => send(action) } : { id, label, x, y, disabled: true }
	})
	return { label: source.props.label, items }
}
export const gridItems = <M>(props: DataGridProps, state: RecordState, send: (intent: RecordIntent) => M) => recordItems({ kind: "grid", props }, state, send)
export const DataGrid = Contact
