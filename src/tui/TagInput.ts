import type { OpenTui } from "@effect/ui-opentui"
import { CREATE, shownOf, TagInputMessage as Msg, type TagInputProps, type TagState } from "../TagInput.core.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { tagInputLabels } from "../locale/en/tagInput.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

const { t } = labels(tagInputLabels)
export const tagItems = <M>(h: LabelOwner, props: TagInputProps, state: TagState, send: (msg: typeof Msg.Type) => M) => {
	const disabled = !!props.disabled
	const full = props.max !== undefined && props.tags.length >= props.max
	const field: TextFieldOptions<M> = { id: "text", label: props.label, value: state.text, x: 0, y: 0, control: true, disabled: disabled || full,
		error: state.error ?? undefined, placeholder: props.placeholder, onChange: (text) => send(Msg.Typed({ text })), onSubmit: send(Msg.Submitted()) }
	const rows: Action<M>[] = props.tags.map((tag, i) => ({ id: `remove:${tag}`, label: t(h, "tagInput.removeTag", { tag }), x: 0, y: i + 1,
		disabled, activate: () => send(Msg.Removed({ tag })) }))
	if (!disabled && !full) for (const { value, label } of shownOf(props, state.text)) rows.push({ id: `pick:${value}`, x: 0, y: rows.length + 1,
		label: value.startsWith(CREATE) ? t(h, "tagInput.addLabel", { label }) : label, activate: () => send(Msg.Picked({ value })) })
	return { field, rows, description: props.description, items: [field, ...rows] }
}
export const TagInput = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof tagItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(TextField(h, at, list.field),
		!!list.description && h.text.style({ fg: tone.muted }).children(list.description),
		actionStrip(h, at, list.rows, (item) => actionRow(h, at, item, item.label), visible))
