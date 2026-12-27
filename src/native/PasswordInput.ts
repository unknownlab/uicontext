import type * as Native from "@effect/ui-native/Native"
import { labels } from "../locale/labels.ts"
import { passwordInputLabels } from "../locale/en/passwordInput.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(passwordInputLabels)
export interface PasswordInputOptions<M> {
	readonly label: string
	readonly value: string
	readonly shown: boolean
	readonly disabled?: boolean | undefined
	readonly onInput: (value: string) => M
	readonly onToggleShown: M
	readonly onSubmit?: M | undefined
	readonly description?: string | undefined
	readonly error?: string | undefined
	readonly testID?: string | undefined
	readonly inputRef?: ReturnType<typeof Native.ref> | undefined
}

/** Use a single input. Reveal never copies the password into a label, a second text node or state. */
export const PasswordInput = <M>(h: Native.H<M>, options: PasswordInputOptions<M>) => {
	const theme = themeOf(h)
	const reveal = t(h, options.shown ? "passwordInput.hide" : "passwordInput.show")
	return h.view.style({ gap: theme.space.xs }).children(
		TextField(h, { key: "secret", label: options.label, value: options.value, secure: !options.shown, disabled: options.disabled,
			autoCorrect: false, autoCapitalize: "none", onChange: options.onInput, onSubmit: options.onSubmit, description: options.description,
			error: options.error, testID: options.testID, inputRef: options.inputRef }),
		h.view.style({ alignItems: "flex-end" }).children(Button(h, {
			label: reveal, size: "sm", emphasis: "ghost", disabled: options.disabled, onPress: options.onToggleShown,
		}, { selected: options.shown })),
	)
}
