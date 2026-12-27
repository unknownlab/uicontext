import type * as Native from "@effect/ui-native/Native"
import type { ToggleOptions } from "../Toggle.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopToggle = <M>(h: Native.H<M>, options: ToggleOptions<M> & {
	readonly hovered?: boolean | undefined
	readonly onHover?: ((over: boolean) => M) | undefined
}) => DesktopButton(h, {
	size: "sm", ...options, emphasis: options.emphasis ?? (options.pressed ? "soft" : "ghost"),
	tone: options.tone ?? (options.pressed ? "accent" : "neutral"),
}, { selected: options.pressed })
