import type * as Native from "@effect/ui-native/Native"
import type { DateDividerOptions } from "../DateDivider.ts"
import { themeOf } from "../Theme.ts"
import { DesktopSeparator } from "./Separator.ts"
export { dayLabel, groupByDay } from "../DateDivider.ts"

export const DesktopDateDivider = <M>(h: Native.H<M>, options: DateDividerOptions) => {
	const theme = themeOf(h)
	return DesktopSeparator(h, { ...options, align: options.align ?? "start" })
		.style({ paddingVertical: theme.space.xs, backgroundColor: theme.color.panel }).prop("accessibilityLabel", options.label)
}
