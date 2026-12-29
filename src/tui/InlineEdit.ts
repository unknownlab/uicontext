import type { OpenTui } from "@effect/ui-opentui"
import { InlineEditMessage as Msg, type InlineEditProps, type InlineState } from "../InlineEdit.core.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { filterLabels } from "../locale/en/filter.ts"
import { dialogLabels } from "../locale/en/dialog.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"

const { t } = labels({ ...filterLabels, ...dialogLabels })
export const editItems = <M>(h: LabelOwner, props: InlineEditProps, state: InlineState, send: (msg: typeof Msg.Type) => M) => {
	const items: Action<M>[] = []
	let field: TextFieldOptions<M> | undefined
	if (!state.editing || props.disabled) items.push({ id: "text", label: `${props.label}: ${props.value || props.placeholder || "—"}`,
		x: 0, y: 0, disabled: !!props.disabled, activate: () => send(Msg.ClickedText()) })
	else {
		const save = send(Msg.PressedKey({ key: "Enter" }))
		field = { id: "text", label: props.label, x: 0, y: 0, control: true, value: state.draft, placeholder: props.placeholder,
			onChange: (value) => send(Msg.UpdatedDraft({ value })), onSubmit: save }
		items.push(field, { id: "save", label: t(h, "filter.save"), x: 0, y: 1, onPress: save },
			{ id: "cancel", label: t(h, "dialog.cancel"), x: 0, y: 2, activate: () => send(Msg.PressedKey({ key: "Escape" })) })
	}
	return { field, items }
}
export const InlineEdit = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof editItems<M>>) =>
	h.box.style({ flexDirection: "column" }).children(list.items.map((item) => item.control && list.field ? TextField(h, at, list.field) : actionRow(h, at, item, item.label)))
