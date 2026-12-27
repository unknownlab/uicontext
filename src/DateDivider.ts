import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, corner, font, space, stroke, weight } from "./tokens.stylex.ts"

// DateDivider: the line that splits a feed by day: "Today", "Yesterday", "Monday", "3 December",
// "28 December 2025". `dayLabel` names a day against `now`, which the caller passes in (so a view
// stays pure and a test can fix the date), in the reader's time zone; `groupByDay` cuts a sorted
// list into those days. The divider is a separator with the day as its name.
//
//   groupByDay(messages, (m) => m.sentAt, { now, timeZone }).map(({ label, items }) => [
//     DateDivider(h, { label }), ...items.map(row) ])

export { dayKey, dayLabel, groupByDay, type DayOptions } from "./domain/DayGroups.ts"

const styles = stylex.create({
	root: {
		display: "flex",
		alignItems: "center",
		gap: space.md,
		paddingBlock: space.sm,
		fontSize: font.xs,
		fontWeight: weight.medium,
		color: color.muted,
		fontVariantNumeric: "tabular-nums",
		whiteSpace: "nowrap",
		"::before": { content: "''", flexGrow: 1, blockSize: stroke.hairline, backgroundColor: color.line },
		"::after": { content: "''", flexGrow: 1, blockSize: stroke.hairline, backgroundColor: color.line },
	},
	start: { "::before": { content: "none" } },
	sticky: { position: "sticky", insetBlockStart: 0, zIndex: 1 },
	pill: {
		paddingBlock: space.xxs,
		paddingInline: space.sm,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: "transparent",
		borderRadius: corner.pill,
	},
	pillSticky: { borderColor: color.line, backgroundColor: color.panel },
})

export interface DateDividerOptions {
	/** The day: from `dayLabel`, or any words. */
	readonly label: string
	/** The label at the start of the line rather than in the middle. */
	readonly align?: "center" | "start" | undefined
	/** Sticks to the top of its scrolling feed, on a pill, while the day's items pass under it. */
	readonly sticky?: boolean | undefined
	readonly style?: Style | undefined
}

/** A line across a feed with the day in it: a separator named for the day. */
export const DateDivider = <M>(h: Html.H<M>, options: DateDividerOptions): View.Content<M> =>
	h.div.attrs({ role: "separator", "aria-label": options.label, ...sx(styles.root, options.align === "start" && styles.start, options.sticky && styles.sticky, options.style) }).children(
		h.span.attrs({ "aria-hidden": "true", ...sx(styles.pill, options.sticky && styles.pillSticky) }).children(options.label),
	)
