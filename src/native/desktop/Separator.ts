import type * as Native from "@effect/ui-native/Native"
import { Separator, type SeparatorOptions } from "../Separator.ts"
import { themeOf } from "../Theme.ts"

/** A vertical toolbar rule stretches to its row without adding a tab stop. */
export const DesktopSeparator = <M>(h: Native.H<M>, options: SeparatorOptions = {}) => {
	const theme = themeOf(h)
	const rule = Separator(h, options).prop("focusable", false)
	return options.orientation === "vertical" && !options.label
		? rule.style({ alignSelf: "stretch", height: "auto", marginVertical: theme.space.xs, flexShrink: 0 })
		: rule.style({ minWidth: 0, maxWidth: "100%" })
}
