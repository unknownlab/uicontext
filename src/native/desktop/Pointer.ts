import type * as Native from "@effect/ui-native/Native"
import { type ControlTarget, themeOf } from "../Theme.ts"
import { desktop } from "../tokens.ts"

/** An owner can track one hovered item by its stable value. No shortcut or window listener per row. */
export interface PointerOptions<M> {
	readonly hovered?: string | null | undefined
	readonly onHover?: ((value: string | null) => M) | undefined
}

/** Pressable still owns keyboard activation, accessibility and pointer cancellation. */
export const pointerTarget = <M>(h: Native.H<M>, options: PointerOptions<M>, style?: Native.ViewStyle): ControlTarget<M> => {
	const t = themeOf(h)
	return (node, value, inert) => {
		const target = node.prop("focusable", !inert).style({
			minHeight: desktop.control, minWidth: desktop.control, cursor: inert ? "auto" : "pointer", ...style,
			...(!inert && options.hovered === value ? { backgroundColor: t.color.hover } : {}),
		})
		return inert || !options.onHover ? target : target.on("pointerEnter", options.onHover(value)).on("pointerLeave", options.onHover(null))
	}
}
