import { dateEntry, datePattern, dateText, type DateFieldProps } from "../DateField.core.ts"
import type { TextFieldOptions } from "./TextField.ts"

/** Give this same item to actionKeys. A null draft shows the saved day, an empty draft
 * asks to clear it. Escape belongs to the screen and drops the draft. */
export const dateItem = <M>(props: DateFieldProps & {
	readonly draft: string | null
	readonly onDraft: (text: string) => M
	readonly onCommit: (value: string | null) => M
}): TextFieldOptions<M> => {
	const disabled = !!props.disabled || !!props.readOnly
	const value = disabled || props.draft === null ? dateText(props.value, props.locale) : props.draft
	const parsed = dateEntry(value, props)
	return { id: props.id ?? props.name ?? "date", x: 0, y: 0, label: props.label, control: true, disabled, value, placeholder: datePattern(props.locale),
		error: props.error ?? (props.draft === null || disabled ? undefined : parsed.problem ?? undefined), onChange: props.onDraft,
		onSubmit: disabled || parsed.problem !== null ? undefined : props.onCommit(parsed.value) }
}

export { TextField as DateField } from "./TextField.ts"
