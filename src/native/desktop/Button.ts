import type * as Native from "@effect/ui-native/Native"
import { Button, type ButtonOptions, type PressState } from "../Button.ts"
import { themeOf, mix } from "../Theme.ts"
import { desktop } from "../tokens.ts"

/** A pointer-sized variant. Touch and mixed-input surfaces keep the stock Button. */
export const DesktopButton = <M>(
	h: Native.H<M>,
	options: ButtonOptions<M> & {
		readonly hovered?: boolean | undefined
		readonly onHover?: ((over: boolean) => M) | undefined
	},
	state?: PressState,
) => {
	const { color: c } = themeOf(h)
	const enabled = !options.disabled && !options.busy && options.onPress !== undefined
	const edge = desktop.control
	const filled = options.emphasis === "solid" || (!options.emphasis && options.tone && options.tone !== "neutral")
	const button = Button(h, options, state).prop("focusable", enabled).style({
		minHeight: edge,
		minWidth: edge,
		...(options.iconOnly ? { width: edge } : {}),
		cursor: enabled ? "pointer" : "auto",
		...(enabled && options.hovered ? (filled ? { opacity: 0.86 } : { backgroundColor: mix(c.accent, c.panel, 0.12) }) : {}),
	})
	return !enabled || !options.onHover ? button : button.on("pointerEnter", options.onHover(true)).on("pointerLeave", options.onHover(false))
}
