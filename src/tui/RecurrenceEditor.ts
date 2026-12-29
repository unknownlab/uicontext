import type { OpenTui } from "@effect/ui-opentui"
import { RecurrenceEditorMessage as Msg, type RecurrenceEditorProps } from "../RecurrenceEditor.core.ts"
import { type RecurrenceDraft, scheduleControls } from "../RecurrenceControls.ts"
import type { LabelOwner } from "../locale/labels.ts"
import type { Cursor } from "./Actions.ts"
import { Contact, type ContactRow } from "./Contact.ts"

export const recurrenceItems = <M>(h: LabelOwner, props: RecurrenceEditorProps, model: RecurrenceDraft, send: (msg: typeof Msg.Type) => M) => {
	const { summary, groups, cron, preview, runs } = scheduleControls(h, props, model)
	const items: ContactRow<M>[] = []
	for (const group of groups) for (const { label, message, selected } of group.choices) items.push({ id: `${group.id}:${label}`, x: 0, y: items.length,
		label: `${selected ? "✓ " : ""}${group.label} · ${label}`, activate: () => send(message) })
	if (cron) items.push({ id: "cron", x: 0, y: items.length, control: true, ...cron, onChange: (text: string) => send(Msg.ChangedCron({ text })), onSubmit: send(Msg.LeftCron()) })
	return { label: summary, items, preview, runs }
}
export const RecurrenceEditor = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof recurrenceItems<M>>, height: number) => {
	const rows = Math.min(list.runs.length, Math.max(1, Math.floor(height / 3)))
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(Contact(h, at, list, height - rows),
		h.scrollbox.style({ height: rows }).children(h.text.children(list.runs.join("\n"))))
}
