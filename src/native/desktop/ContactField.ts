import type * as Native from "@effect/ui-native/Native"
import type { TextFieldOptions } from "../TextField.ts"
import { themeOf } from "../Theme.ts"
import { DesktopField } from "./TextField.ts"

export const ContactField = <M>(h: Native.H<M>, options: TextFieldOptions<M>) => {
	const theme = themeOf(h)
	return h.view.key(options.key ?? options.testID ?? options.label).style({ gap: theme.space.xs }).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).children(options.label, options.required ? " *" : ""),
		DesktopField(h, { ...options, id: options.testID ?? options.label, invalid: !!options.error, hint: options.error ?? options.hint,
			onFocus: (focused) => focused ? options.onFocus : options.onBlur }),
		!!options.error && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(options.error))
}
