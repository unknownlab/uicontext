import type * as Native from "@effect/ui-native/Native"
import { a11yState } from "../AccessibilityState.ts"
import { themeOf } from "../Theme.ts"
import { desktop } from "../tokens.ts"

/** A controlled, single-line Fabric field. Let the native editor own selection and IME. */
export function DesktopField<M>(
	h: Native.H<M>,
	options: {
		readonly id: string
		readonly label: string
		readonly value: string
		readonly placeholder?: string | undefined
		readonly disabled?: boolean | undefined
		readonly readOnly?: boolean | undefined
		readonly secure?: boolean | undefined
		readonly hint?: string | undefined
		readonly invalid?: boolean | undefined
		readonly autoFocus?: boolean | undefined
		readonly onChange: (value: string) => M
		readonly onSubmit?: M | undefined
		readonly onKey?: ((key: string) => M | undefined) | undefined
		readonly onFocus?: ((focused: boolean) => M | undefined) | undefined
	},
) {
	const t = themeOf(h)
	const c = t.color
	let field = h.input
		.key(options.id)
		.prop("testID", options.id)
		.prop("accessibilityLabel", options.label)
		.value(options.value)
		.placeholder(options.placeholder ?? "")
		.prop("autoCorrect", false)
		.prop("placeholderTextColor", c.faint)
		.prop("selectionColor", c.accent)
		.prop("accessibilityHint", options.hint)
		.prop("focusable", !options.disabled)
		.prop("editable", !options.disabled && !options.readOnly)
		.prop("accessibilityState", a11yState({ disabled: !!options.disabled }))
		.prop("autoFocus", !options.disabled && options.autoFocus)
		.prop("autoCapitalize", "none")
		.prop("secureTextEntry", options.secure)
		.style({
			height: desktop.field,
			paddingVertical: desktop.inset,
			paddingHorizontal: t.space.md,
			fontSize: desktop.body,
			color: c.fg,
			backgroundColor: c.panel,
			borderRadius: t.corner.control,
			borderWidth: 1,
			borderColor: options.invalid ? c.danger : c.lineStrong,
			opacity: options.disabled ? t.state.disabled : 1,
		})
	if (options.disabled) return field
	if (!options.readOnly) field = field.on("input", ({ value }) => options.onChange(value))
	if (options.onSubmit !== undefined) field = field.prop("submitBehavior", "submit").on("submit", options.onSubmit)
	if (options.onFocus) field = field.on("focus", () => options.onFocus?.(true)).on("blur", () => options.onFocus?.(false))
	if (options.onKey) field = field.on("keyPress", ({ key }) => options.onKey?.(key))
	return field
}
