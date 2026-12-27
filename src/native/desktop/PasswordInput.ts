import type * as Native from "@effect/ui-native/Native"
import { labels } from "../../locale/labels.ts"
import { passwordInputLabels } from "../../locale/en/passwordInput.ts"
import type { PasswordInputOptions } from "../PasswordInput.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

const { t } = labels(passwordInputLabels)

export const DesktopPasswordInput = <M>(h: Native.H<M>, options: PasswordInputOptions<M>) => {
	const theme = themeOf(h)
	return h.view.style({ gap: theme.space.xs }).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).children(options.label),
		h.view.style({ flexDirection: "row", alignItems: "center", gap: theme.space.xs }).children(
			DesktopField(h, { id: options.testID ?? "password", label: options.label, secure: !options.shown, disabled: options.disabled,
				value: options.value, invalid: !!options.error, hint: options.error || options.description, onChange: options.onInput, onSubmit: options.onSubmit,
			}).style({ flex: 1, minWidth: 0 }),
			DesktopButton(h, { label: t(h, options.shown ? "passwordInput.hide" : "passwordInput.show"),
				size: "sm", emphasis: "ghost", disabled: options.disabled, onPress: options.onToggleShown }, { selected: options.shown }),
		),
		options.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(options.description),
		!!options.error && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(options.error),
	)
}
