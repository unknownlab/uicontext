import { Schema } from "effect"
import { DetailIntent, DetailState, detailState, detailStep } from "../../src/keyboard/DetailControls.ts"
import { PropertyIntent, PropertyState, propertyState, propertyStep } from "../../src/keyboard/PropertyControls.ts"
import { changeWork, detailProps, initialWork, openWork, pickerProps, saveWork, Work } from "./work.ts"

export const Editor = Schema.Struct({ work: Work, detail: DetailState, picker: PropertyState, session: Schema.Int })
export type Editor = typeof Editor.Type
export const editor = (work = initialWork(), session = 0): Editor => {
	const id = work.draft?.id ?? work.selected
	return { work, session, detail: detailState(id, `work-${session}`), picker: propertyState(`${id}-${session}`) }
}
export const commands = {
	NewRecord: {}, DeleteRecord: {}, UndoRecord: {}, Preview: {}, Select: { id: Schema.String }, Edit: { intent: DetailIntent }, Pick: { intent: PropertyIntent }, Save: {},
}
export const select = (m: Editor, id: string) => editor(openWork(m.work, id), m.session + 1)
export const save = (m: Editor) => {
	const work = saveWork(m.work)
	return work.draft ? { ...m, work } : editor(work, m.session)
}
export function edit(m: Editor, intent: DetailIntent): Editor {
	if (!m.work.draft) return m
	const { state, event } = detailStep(detailProps(m.work.draft), m.detail, intent)
	if (event?._tag !== "RequestedEdit") return { ...m, detail: state }
	// Detail commits to the local draft. Only Save writes to the list.
	return { ...m, detail: { ...state, pending: [], last: null }, work: changeWork(m.work, event.key, event.value) }
}
export function pick(m: Editor, intent: PropertyIntent): Editor {
	if (!m.work.draft) return m
	const { state, event } = propertyStep(pickerProps(m.work.draft), m.picker, intent)
	return { ...m, picker: state, work: event ? changeWork(m.work, event.key, event.value) : m.work }
}
