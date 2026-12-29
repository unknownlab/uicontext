import { InlineCreateMessage as Msg, type InlineCreateModel, type InlineCreateProps, isOpen, refusal, valuesOf } from "../InlineCreate.core.ts"
import { dialogLabels } from "../locale/en/dialog.ts"
import { inlineCreateLabels } from "../locale/en/inlineCreate.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import type { ContactRow } from "./Contact.ts"
import { chipItems } from "./RecordChips.ts"

export { Contact as InlineCreate } from "./Contact.ts"
export { createStep, initialCreate, InlineCreateEvents, InlineCreateMessage, InlineCreateModel, InlineCreateProps } from "../InlineCreate.core.ts"
const { t } = labels({ ...inlineCreateLabels, ...dialogLabels })

/** Use createStep at the owner; point at title in control mode on open and after a retry. */
export const inlineCreateItems = <M>(h: LabelOwner, props: InlineCreateProps, model: InlineCreateModel, send: (msg: Msg) => M) => {
	const items: ContactRow<M>[] = []
	const add = (id: string, label: string, message: Msg, disabled = false) =>
		items.push({ id, label, disabled, x: 0, y: items.length, activate: () => send(message) })
	const failed = refusal(props, model)
	if (!isOpen(props, model)) add("add", props.label, Msg.ClickedAdd())
	else {
		const next = Msg.Submitted({ close: false })
		const blank = !model.title.trim()
		items.push({ id: "title", control: true, x: 0, y: 0, label: t(h, "inlineCreate.title"), placeholder: props.placeholder,
			value: model.title, onChange: (title: string) => send(Msg.ChangedTitle({ title })), onSubmit: send(next) })
		if (props.describe) items.push({ id: "description", control: true, x: 0, y: 1, label: t(h, "inlineCreate.description"),
			placeholder: t(h, "inlineCreate.addDescription"), value: model.description, onChange: (description: string) => send(Msg.ChangedDescription({ description })) })
		items.push(...chipItems(h, props.fields, valuesOf(props, model), items.length, (key, value) => send(Msg.PickedValue({ key, value }))))
		add("next", t(h, props.open ? "inlineCreate.create" : "dialog.createAndKeepOpen"), next, blank)
		if (!props.open) {
			add("create", t(h, "inlineCreate.create"), Msg.Submitted({ close: true }), blank)
			add("cancel", t(h, model.seq > 0 && blank ? "inlineCreate.done" : "inlineCreate.cancel"), Msg.ClickedCancel())
		}
	}
	if (failed) add(`retry:${failed.request}`, t(h, "inlineCreate.editAgain"), Msg.ClickedEditAgain({ request: failed.request }))
	return { label: props.label, items, preview: failed?.reason ?? "" }
}
