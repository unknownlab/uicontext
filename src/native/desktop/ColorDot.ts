import type * as Native from "@effect/ui-native/Native"
import { ColorDot, type ColorDotOptions } from "../ColorDot.ts"
import { themeOf } from "../Theme.ts"

/** Show the name alongside the swatch when space permits, with one accessible name. */
export const DesktopColorDot = <M>(h: Native.H<M>, options: ColorDotOptions & { readonly showLabel?: boolean }) => {
	const { label, showLabel, ...dot } = options
	if (!showLabel || !label) return ColorDot(h, { ...options, size: options.size ?? "xs" })
	const theme = themeOf(h)
	return h.view.style({ flexDirection: "row", gap: theme.space.xs, alignItems: "center", minWidth: 0 }).children(
		ColorDot(h, dot), h.text.style({ ...theme.type.meta, color: theme.color.fg, flexShrink: 1 }).children(label))
}
