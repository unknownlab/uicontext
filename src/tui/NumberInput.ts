import type { OpenTui } from "@effect/ui-opentui"
import { clamp, type Format, formatted, parsed, stepped } from "../NumberInput.core.ts"
import { labels } from "../locale/labels.ts"
import { numberInputLabels } from "../locale/en/numberInput.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"

const { t } = labels(numberInputLabels)
/** The owner retains partial input until submit and clears the draft on acceptance or cancel. */
export const numberItems = <M>(options: {
	readonly label: string
	readonly value: number | null
	readonly draft: string | null
	readonly min?: number
	readonly max?: number
	readonly step?: number
	readonly format?: Format
	readonly locale?: string
	readonly disabled?: boolean
	readonly readOnly?: boolean
	readonly error?: string
	readonly onDraft: (text: string, value: number | null) => M
	readonly onCommit: (value: number | null) => M
}) => {
	const { value, draft, locale, format, min, max } = options
	const current = draft === null ? value : parsed(draft, locale, format)
	const invalid = draft !== null && draft.trim() !== "" && current === null
	const locked = !!options.disabled || !!options.readOnly
	const editor: TextFieldOptions<M> = { id: "value", x: 0, y: 0, control: true, label: options.label, disabled: locked,
		value: draft ?? formatted(value, locale, format), error: options.error, onChange: (text) => options.onDraft(text, parsed(text, locale, format)),
		onSubmit: locked || invalid ? undefined : options.onCommit(current === null ? null : clamp(current, min, max)) }
	const controls = [-1, 1].map((sign, i): Action<M> => {
		const next = stepped(current, sign * (options.step ?? 1), min, max)
		return { id: sign < 0 ? "minus" : "plus", label: options.label, x: i, y: 1, disabled: locked || invalid || next === current,
			activate: () => options.onCommit(next) }
	})
	return { editor, controls, items: [editor, ...controls] }
}

export const NumberInput = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof numberItems<M>>) =>
	h.box.style({ flexDirection: "column", minWidth: 0 }).children(TextField(h, at, list.editor),
		h.box.style({ flexDirection: "row" }).children(list.controls.map((item) => h.box.key(item.id).style({ flexGrow: 1, flexBasis: 0, minWidth: 0 }).children(
			actionRow(h, at, item, t(h, item.id === "minus" ? "numberInput.decreaseLabel" : "numberInput.increaseLabel", { label: item.label }))))))
