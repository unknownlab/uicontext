import { iconStroke } from "./IconStroke.ts"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { DatePicker } from "./DatePicker.ts"
import { sx, liveRegion, visuallyHidden } from "./Sx.ts"
import { TimePicker } from "./TimePicker.ts"
import { TimeZonePicker } from "./TimeZonePicker.ts"
import { tint } from "./tints.stylex.ts"
import { color, corner, font, space, weight } from "./tokens.stylex.ts"
import { DateTimePickerLogic, DateTimePickerMessage, dateTimeFields } from "./DateTimePicker.core.ts"

export { DateTimePickerProps, DateTimePickerEvents, DateTimePickerLogic, resolveDateTime } from "./DateTimePicker.core.ts"

// DateTimePicker: a day, a time and, when it matters, a time zone: a meeting, a booking, a release.
// The value is the wall-clock time in `timeZone` ("2026-12-04T09:30"), and every pick also reports
// the instant it names, so the app stores one unambiguous moment. On the night the clocks change, a
// time that doesn't happen moves to the one that does and a time that happens twice is the first;
// either way a note says so. When the zone isn't the reader's, a note gives the time in theirs.
//
//   DateTimePicker(h, {
//     props: { label: "Starts", value: model.start, timeZone: model.zone, now: model.now, zonePicker: true },
//     onEmit: { RequestedChange: ({ value, timeZone }) => Msg.PickedStart({ value, timeZone }) },
//   })

const styles = stylex.create({
	// a container, so the day and the time sit side by side only where there's room
	root: { display: "grid", gap: space.sm, inlineSize: "100%", minInlineSize: 0, margin: 0, padding: 0, borderWidth: 0, containerType: "inline-size" },
	notes: { display: "grid", gap: space.sm },
	legend: { padding: 0, marginBottom: space.sm, fontWeight: weight.semibold, fontSize: font.sm, color: color.fg },
	// the day and the time side by side, and stacked in a narrow column
	row: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr)", "@container (min-width: 26rem)": "minmax(0, 3fr) minmax(0, 2fr)" },
		gap: space.md,
		alignItems: "start",
	},
	note: {
		display: "flex",
		gap: space.sm,
		margin: 0,
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderRadius: `calc(${corner.card} - 4px)`,
		backgroundColor: color.raised,
		fontSize: font.sm,
		color: color.muted,
		fontVariantNumeric: "tabular-nums",
	},
	warn: { color: color.warning, backgroundColor: tint.warningWash },
	noteIcon: { flexShrink: 0, marginTop: 2 },
})

export const DateTimePicker = /* @__PURE__ */ Html.component(DateTimePickerLogic).make({
	view: (h, model) => {
		const p = h.props
		const { id, date, time, zone, notes } = dateTimeFields(h, p, model)
		return h.fieldset.attrs({ id, "aria-describedby": notes.length > 0 ? `${id}-notes` : undefined, ...sx(styles.root) }).children(
			h.legend.attrs(sx(styles.legend, p.hideLabel && visuallyHidden)).children(p.label),
			h.div.attrs(sx(styles.row)).children(
				DatePicker(h, {
					key: "date",
					props: date,
					onEmit: { RequestedClose: () => undefined, RequestedChange: ({ value }) => DateTimePickerMessage.PickedDate({ value }) },
				}),
				TimePicker(h, {
					key: "time",
					props: time,
					onEmit: { RequestedChange: ({ value }) => DateTimePickerMessage.PickedTime({ value }) },
				}),
			),
			p.zonePicker === true &&
				TimeZonePicker(h, {
					key: "zone",
					props: zone,
					onEmit: { RequestedChange: ({ value }) => DateTimePickerMessage.PickedZone({ value }) },
				}),
			h.div.attrs({ id: `${id}-notes`, "aria-live": "polite", ...sx(liveRegion.quiet, styles.notes) }).children(
					notes.length > 0 ? notes.map((note, i) =>
						h.p.key(String(i)).attrs(sx(styles.note, note.warn && styles.warn)).children(
							h.svg.attrs({ width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "aria-hidden": "true", ...sx(iconStroke.w150, styles.noteIcon) }).children(
								h.path.attrs({ d: note.warn ? "M8 5.5v3M8 11h.01M7.1 2.6 1.6 12a1 1 0 0 0 .9 1.5h11a1 1 0 0 0 .9-1.5L8.9 2.6a1 1 0 0 0-1.8 0z" : "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 7.5V11M8 5h.01" }),
							),
							h.span.children(note.text),
						),
					) : null,
				),
		)
	},
})
