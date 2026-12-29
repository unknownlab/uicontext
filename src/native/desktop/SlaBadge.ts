import type * as Native from "@effect/ui-native/Native"
import { SlaBadge, type SlaBadgeOptions } from "../SlaBadge.ts"
import { themeOf } from "../Theme.ts"

/** A table can switch from the short clock to the full sentence as its column grows. */
export const DesktopSlaBadge = <M>(h: Native.H<M>, options: SlaBadgeOptions & { readonly columnWidth?: number }) => {
	const theme = themeOf(h)
	const long = options.long ?? (options.columnWidth !== undefined && options.columnWidth >= theme.font.sm * 24)
	return SlaBadge(h, { ...options, long }).style({ maxWidth: "100%", flexShrink: 1, paddingVertical: theme.space.xxs })
}
