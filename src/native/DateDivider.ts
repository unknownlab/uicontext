import type * as Native from "@effect/ui-native/Native"
import { Separator } from "./Separator.ts"
import { themeOf } from "./Theme.ts"

export { dayKey, dayLabel, groupByDay, type DayOptions } from "../domain/DayGroups.ts"
export interface DateDividerOptions {
	readonly label: string
	readonly align?: "center" | "start" | undefined
	readonly testID?: string | undefined
}

/** Give the containing list a sticky header index when pinning a day while it scrolls. */
export const DateDivider = <M>(h: Native.H<M>, options: DateDividerOptions) => {
	const theme = themeOf(h)
	return Separator(h, options).style({ paddingVertical: theme.space.sm, backgroundColor: theme.color.panel })
}
