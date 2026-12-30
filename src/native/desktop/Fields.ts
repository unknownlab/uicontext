import type * as Native from "@effect/ui-native/Native"
import { fieldRows, type FieldOptions } from "../../keyboard/FieldRows.ts"
import { FieldValue } from "../Fields.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export { currentFieldAction, type FieldAction, type FieldOptions } from "../../keyboard/FieldRows.ts"
export { FieldValue, Pill, type FieldValueOptions } from "../Fields.ts"

/** A narrow inspector stacks labels and values. The cell action is a separate tab stop. */
export const DesktopFieldRows = <M>(h: Native.H<M>, options: FieldOptions<M> & { readonly width: number }) => {
	const { type, color, space, stroke } = themeOf(h)
	const side = options.width >= 420
	return h.view.prop("role", "list").prop("accessibilityLabel", options.item.title).style({ minWidth: 0 }).children(
		fieldRows(h, options).map(({ id, field, value, locale, text, hint, trigger, failed }) =>
			h.view.key(id).prop("role", "listitem").style({ flexDirection: side ? "row" : "column", gap: side ? space.md : space.xs,
				minWidth: 0, paddingVertical: space.sm, borderBottomWidth: stroke.hairline, borderColor: color.line }).children(
				h.text.style({ ...type.meta, color: color.muted, ...(side && { width: "30%" }) }).children(field.label),
				h.view.prop("accessible", true).prop("accessibilityLabel", `${field.label}: ${text}${hint ? `, ${hint}` : ""}`)
					.style({ minWidth: 0, ...(side && { flex: 1 }), gap: space.xs, alignItems: "flex-start" }).children(
						FieldValue(h, { property: field, value, locale, labelEmpty: true }),
						!!hint && h.text.style({ ...type.meta, color: failed ? color.danger : color.muted }).children(hint)),
				trigger && DesktopButton(h, { label: trigger.label, accessibilityLabel: `${trigger.label}: ${field.label}`, onPress: trigger.activate(),
					emphasis: "outline", size: "sm" }).key(trigger.id).style({ maxWidth: side ? "30%" : "100%" }))),
	)
}
