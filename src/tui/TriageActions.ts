import type { LabelOwner } from "../locale/labels.ts"
import { TriageActionsMessage as Msg, type TriageActionsModel, type TriageActionsProps } from "../TriageActions.core.ts"
import { triagePanel } from "../TriageControls.ts"
import type { ContactRow } from "./Contact.ts"
import { chipItems } from "./RecordChips.ts"
import { snoozeItems } from "./SnoozePicker.ts"

export { Contact as TriageActions } from "./Contact.ts"
export { initialTriage, triageStep, TriageActionsEvents, TriageActionsMessage, TriageActionsModel, TriageActionsProps, TriagePanel } from "../TriageActions.core.ts"
export { triageBindings } from "../TriageControls.ts"

type Message = typeof Msg.Type

/** Keep one model per subject. Let the owner apply triageStep's events in order. */
export const triageItems = <M>(h: LabelOwner, props: TriageActionsProps, model: TriageActionsModel, send: (msg: Message) => M) => {
	const { title, actions, decision, comparison, snooze, another, unsnooze, cancel } = triagePanel(h, props, model)
	const items: ContactRow<M>[] = []
	const add = (id: string, label: string, message: Message, disabled = !!props.busy) =>
		items.push({ id, label, disabled, x: 0, y: items.length, activate: () => send(message) })
	for (const { action, label } of actions) add(action, label, Msg.PressedAction({ action }))
	if (decision) {
		items.push({ id: "note", x: 0, y: 0, control: true, disabled: !!props.busy, label: decision.note, value: model.note,
			onChange: (text: string) => send(Msg.EditedNote({ text })) })
		items.push(...chipItems(h, decision.fields, decision.values, items.length, (key, value) => send(Msg.PickedValue({ key, value })), props.busy))
		add("follow", `${decision.subscribed ? "☑" : "☐"} ${decision.follow}`, Msg.ToggledSubscribe({ on: !decision.subscribed }))
		add(`confirm:${props.open}`, decision.confirm, Msg.PressedConfirm())
	}
	if (snooze && !props.busy) items.push(...snoozeItems(h, { ...snooze, onText: (text) => send(Msg.TypedSnooze({ text })),
		onChange: (until) => send(Msg.PickedSnooze({ until })) }).items)
	if (unsnooze) add("unsnooze", unsnooze, Msg.PressedUnsnooze())
	if (another) add("another", another, Msg.PressedAction({ action: "duplicate" }))
	if (comparison) add(`duplicate:${comparison.id}`, `${comparison.original} · ${comparison.confirm}`, Msg.PressedConfirm())
	if (props.open != null) add("cancel", cancel, Msg.ChangedOpen({ open: false }), false)
	return { label: comparison?.current ?? title, items, preview: comparison?.hint ?? "" }
}
