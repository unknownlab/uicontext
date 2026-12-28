import type * as Native from "@effect/ui-native/Native"
import { fieldId } from "../../forms/Form.core.ts"
import { fieldRef, type FormFieldOptions } from "../Form.ts"
import { fieldName } from "../FieldName.ts"
import { themeOf } from "../Theme.ts"
import { DesktopField } from "./TextField.ts"

export { focusField, make } from "../Form.ts"

/** In a narrow inspector keep the label above the field. In a wide one `labelWidth`
 * aligns the editors down the column. Never remount an editor for a width change. */
export function DesktopFormField<M>(h: Native.H<M>, options: Pick<FormFieldOptions<M>, "form" | "field" | "pending" | "label" | "onChange" | "onSubmit" | "onBlur" | "description" | "disabled" | "placeholder" | "secure"> & {
	readonly labelWidth?: number | undefined
	readonly onCancel?: M | undefined
}) {
	const { field, form, labelWidth } = options
	const t = themeOf(h)
	const locked = options.pending || options.disabled
	return h.view.style({ flexDirection: labelWidth ? "row" : "column", gap: t.space.sm }).children(
		h.text.style({ ...t.type.control, width: labelWidth, color: t.color.fg }).children(options.label, field.required ? " *" : ""),
		h.view.style({ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: t.space.xs }).children(
			DesktopField(h, { label: fieldName(h, options.label, field.required), id: fieldId(form, field.path), value: String(field.value ?? ""), disabled: locked,
				secure: options.secure, invalid: !!field.error, hint: field.error ?? options.description, placeholder: options.placeholder,
				onChange: options.onChange, onFocus: (focused) => focused ? undefined : options.onBlur,
				onSubmit: field.checking ? undefined : options.onSubmit, onKey: (key) => key === "Escape" ? options.onCancel : undefined }).ref(fieldRef(form, field.path)),
			options.description !== undefined && h.text.style({ ...t.type.meta, color: t.color.muted }).children(options.description),
			field.error !== undefined && h.text.prop("role", "alert").style({ ...t.type.meta, color: t.color.danger }).children(field.error),
		),
	)
}
