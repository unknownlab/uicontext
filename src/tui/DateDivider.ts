import type { OpenTui } from "@effect/ui-opentui"
import { Separator } from "./Separator.ts"
import { tone } from "./tone.ts"
export { dayLabel, dayKey, groupByDay, type DayOptions } from "../domain/DayGroups.ts"

export const DateDivider = <M>(h: OpenTui.H<M>, options: { readonly label: string; readonly align?: "center" | "start" }) =>
	h.box.style({ flexDirection: "row", height: 1, flexShrink: 0, gap: 1 }).children(
		options.align !== "start" && Separator(h),
		h.text.style({ fg: tone.muted, truncate: true, wrapMode: "none", flexShrink: 1 }).children(options.label), Separator(h),
	)
