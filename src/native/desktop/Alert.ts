import type * as Native from "@effect/ui-native/Native"
import { Callout, type CalloutOptions } from "../Callout.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

/** The message announces itself without taking focus away from the editor. */
export const DesktopAlert = <M, R = never>(h: Native.H<M>, options: CalloutOptions & {
	readonly action?: { readonly label: string; readonly onPress: M; readonly busy?: boolean }
}, content: string | Native.NoTextInput<M, R>) => {
	const theme = themeOf(h)
	return h.view.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm }).children(
		Callout(h, options, content).style({ flexGrow: 1, flexShrink: 1, padding: theme.space.sm }),
		options.action && DesktopButton(h, { ...options.action, emphasis: "soft" }))
}
