import { RecurrenceEditorLogic, RecurrenceEditorMessage, describeRecurrence, nextRuns, toCron, minutesOf, weekdayName, order, nthNames, ordinal, runText } from "./RecurrenceEditor.core.ts"
export { RecurrenceEditorProps, RecurrenceEditorEvents, Frequency, Recurrence, weekdayMornings, nextRuns, describeRecurrence, toCron, fromCron } from "./RecurrenceEditor.core.ts"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Input, Select } from "./FormControls.ts"
import { sx } from "./Sx.ts"
import { color, corner, density, font, motion, space, stroke, weight, family } from "./tokens.stylex.ts"
import { touchArea } from "./touch.stylex.ts"
import { labels, localeOf, timeZoneOf } from "./Locale.ts"
import { recurrenceEditorLabels } from "./locale/en/recurrenceEditor.ts"

const { t } = labels(recurrenceEditorLabels)

// RecurrenceEditor: when something repeats: a meeting, a report an agent writes every Monday, a
// backup each night, an invoice on the first of the month. Hourly, daily, weekly or monthly, every
// so many; the days of the week; one time or several; a day of the month or "the last Friday"; and
// when it stops. Above, the rule in a sentence ("Every 2 weeks on Monday and Thursday at 9:00 AM");
// below, the next runs, so people see what they made. Schedules cron can say show as cron, and a
// cron line pasted in fills the form, for the five-field schedules people mostly write.
//
// Times are wall-clock times in `timeZone`, which the app names and converts; the next runs count
// from `from` ("2026-03-04T10:30"), which the app passes in.
//
//   RecurrenceEditor(h, { props: { label: "Weekly report", value: rule, from: now, timeZone: "Europe/Berlin" },
//     onEmit: { RequestedChange: ({ value }) => Msg.Scheduled({ rule: value }) } })
//
// `describeRecurrence`, `nextRuns`, `toCron` and `fromCron` work alone, on a server too.

const styles = stylex.create({
	root: { display: "grid", gap: space.md, minInlineSize: 0, containerType: "inline-size", inlineSize: "100%" },
	title: { margin: 0, fontSize: font.sm, fontWeight: weight.semibold, color: color.fg },
	summary: {
		margin: 0,
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderRadius: corner.control,
		backgroundColor: color.raised,
		fontSize: font.sm,
		fontWeight: weight.medium,
		color: color.fg,
	},
	grid: {
		display: "grid",
		gridTemplateColumns: { default: "7rem minmax(0, 1fr)", "@container (max-width: 420px)": "minmax(0, 1fr)" },
		columnGap: space.md,
		rowGap: { default: space.md, "@container (max-width: 420px)": space.xs },
		alignItems: "center",
	},
	rowLabel: { fontSize: font.sm, color: color.muted, alignSelf: "start", paddingBlockStart: { default: space.sm, "@container (max-width: 420px)": 0 } },
	rowLabelGap: { marginBlockStart: { default: 0, "@container (max-width: 420px)": space.sm } },
	inline: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, minInlineSize: 0, fontSize: font.sm, color: color.fg },
	stack: { display: "grid", gap: space.sm, justifyItems: "start", minInlineSize: 0, margin: 0, padding: 0, borderWidth: 0 },
	number: { inlineSize: "4.5rem" },
	select: { inlineSize: "auto" },
	// a phone sets the time at 16px, beside the browser's own clock button
	time: { inlineSize: { default: "8rem", "@media (pointer: coarse)": "9.5rem" } },
	date: { inlineSize: "10.5rem" },
	days: { display: "flex", flexWrap: "wrap", gap: space.xs },
	day: {
		position: "relative",
		minInlineSize: { default: `calc(${density.control} + 8px)`, "@media (pointer: coarse)": 44 },
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		paddingInline: space.xs,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: { default: color.line, ":is([aria-pressed=true])": color.accent },
		borderRadius: corner.control,
		backgroundColor: {
			default: color.panel,
			":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover },
			":is([aria-pressed=true])": color.accent,
		},
		color: { default: color.fg, ":is([aria-pressed=true])": color.accentFg },
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: weight.medium,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: stroke.focusGap,
		transform: { default: "none", ":active": `scale(${motion.press})` },
		transitionProperty: "background-color, color, border-color, transform",
		transitionDuration: motion.fast,
	},
	times: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, margin: 0, padding: 0, listStyle: "none" },
	timeItem: { display: "inline-flex", alignItems: "center", gap: space.xxs },
	icon: {
		position: "relative",
		display: "inline-grid",
		placeItems: "center",
		inlineSize: `calc(${density.control} - 4px)`,
		blockSize: `calc(${density.control} - 4px)`,
		padding: 0,
		borderWidth: 0,
		borderRadius: corner.control,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		"::after": { content: touchArea.content, position: "absolute", insetInline: touchArea.reach, insetBlock: touchArea.reach },
	},
	add: {
		position: "relative",
		minBlockSize: { default: `calc(${density.control} - 4px)`, "@media (pointer: coarse)": 44 },
		paddingInline: space.sm,
		borderWidth: stroke.hairline,
		borderStyle: "dashed",
		borderColor: color.line,
		borderRadius: corner.control,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
	},
	radio: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm, minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 }, fontSize: font.sm, color: color.fg },
	radioLabel: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.sm,
		minInlineSize: { default: null, "@media (pointer: coarse)": 44 },
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		cursor: "pointer",
	},
	radioInput: { inlineSize: 16, blockSize: 16, margin: 0, accentColor: color.fg },
	zone: { fontSize: font.xs, color: color.muted },
	note: { margin: 0, fontSize: font.xs, color: color.muted },
	problem: { margin: 0, fontSize: font.xs, color: color.danger },
	cron: { inlineSize: "min(100%, 16rem)", fontFamily: family.mono, direction: "ltr" },
	runs: {
		display: "grid",
		gap: space.xxs,
		margin: 0,
		paddingBlock: space.sm,
		paddingInline: space.md,
		listStyle: "none",
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		fontSize: font.sm,
		fontVariantNumeric: "tabular-nums",
		color: color.fg,
	},
	runsHead: { margin: 0, fontSize: font.xs, fontWeight: weight.semibold, color: color.muted },
	none: { color: color.muted },
})

/** The model after a change: the rule, and the cron line rewritten to match. */
export const RecurrenceEditor = /* @__PURE__ */ Html.component(RecurrenceEditorLogic).make({
	view: (h, model) => {
		const props = h.props
		const base = props.id ?? "repeat"
		const locale = localeOf(h, props.locale)
		const r = props.value
		const runs = nextRuns(r, props.from, props.preview ?? 5)
		const cron = toCron(r)
		const units = { hourly: ["hour", "hours"], daily: ["day", "days"], weekly: ["week", "weeks"], monthly: ["month", "months"] }[r.frequency]
		const zone = timeZoneOf(h, props.timeZone) === undefined ? null : h.span.attrs(sx(styles.zone)).children(timeZoneOf(h, props.timeZone))
		const label = (text: string, forId?: string, gap = false) =>
			forId === undefined
				? h.span.attrs({ id: `${base}-${text.toLowerCase().replace(/\W+/g, "-")}`, ...sx(styles.rowLabel, gap && styles.rowLabelGap) }).children(text)
				: h.label.attrs({ for: forId, ...sx(styles.rowLabel, gap && styles.rowLabelGap) }).children(text)
		const radio = (name: string, value: string, checked: boolean, onPick: () => typeof RecurrenceEditorMessage.Type, inputId: string) =>
			h.input
				.attrs({ type: "radio", name: `${base}-${name}`, value, id: inputId, ...sx(styles.radioInput) })
				.checked(checked)
				.on("change", onPick)
		const removeIcon = h.svg.attrs({ viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", "aria-hidden": "true" }).children(
			h.path.attrs({ d: "M4 4l8 8M12 4l-8 8", stroke: "currentColor", "stroke-width": "1.4", "stroke-linecap": "round" }),
		)
		return h.section.attrs({ "aria-labelledby": `${base}-title`, ...sx(styles.root) }).children(
			h.h3.attrs({ id: `${base}-title`, ...sx(styles.title) }).children(props.label),
			h.p.attrs({ role: "status", ...sx(styles.summary) }).children(describeRecurrence(r, locale)),
			h.div.attrs(sx(styles.grid)).children(
				label("Repeats", `${base}-frequency`),
				h.div.attrs(sx(styles.inline)).children(
					Select(h, { style: styles.select })
						.attrs({ id: `${base}-frequency` })
						.value(r.frequency)
						.on("change", ({ value }) => RecurrenceEditorMessage.PickedFrequency({ frequency: value }))
						.children(
							h.option.attrs({ value: "hourly" }).children(t(h, "recurrenceEditor.hourly")),
							h.option.attrs({ value: "daily" }).children(t(h, "recurrenceEditor.daily")),
							h.option.attrs({ value: "weekly" }).children(t(h, "recurrenceEditor.weekly")),
							h.option.attrs({ value: "monthly" }).children(t(h, "recurrenceEditor.monthly")),
						),
					h.span.attrs({ id: `${base}-every` }).children(t(h, "recurrenceEditor.every")),
					Input(h, { style: styles.number })
						.attrs({ type: "number", min: "1", max: "99", inputmode: "numeric", "aria-labelledby": `${base}-every ${base}-unit` })
						.value(String(r.interval))
						.on("input", ({ value }) => RecurrenceEditorMessage.ChangedInterval({ text: value })),
					h.span.attrs({ id: `${base}-unit` }).children(r.interval === 1 ? units[0] : units[1]),
				),
				r.frequency === "weekly"
					? [
						label("On", undefined, true),
						h.div.attrs({ role: "group", "aria-labelledby": `${base}-on`, ...sx(styles.days) }).children(
							order(props.weekStart ?? 1).map((d) =>
								h.button
									.key(String(d))
									.attrs({ type: "button", "aria-pressed": r.weekdays.includes(d) ? "true" : "false", title: weekdayName(d, locale, "long"), ...sx(styles.day) })
									.on("click", RecurrenceEditorMessage.ToggledWeekday({ day: d }))
									.children(weekdayName(d, locale, "short"))),
						),
					]
					: null,
				r.frequency === "monthly"
					? [
						label("On", undefined, true),
						h.div.attrs({ role: "radiogroup", "aria-labelledby": `${base}-on`, ...sx(styles.stack) }).children(
							h.div.attrs(sx(styles.radio)).children(
								h.label.attrs(sx(styles.radioLabel)).children(radio("month", "day", r.monthBy === "day", () => RecurrenceEditorMessage.PickedMonthBy({ by: "day" }), `${base}-by-day`), t(h, "recurrenceEditor.day")),
								Select(h, { size: "sm", style: styles.select })
									.attrs({ "aria-label": t(h, "recurrenceEditor.dayOfTheMonth") })
									.disabled(r.monthBy !== "day")
									.value(String(r.monthDay))
									.on("change", ({ value }) => RecurrenceEditorMessage.PickedMonthDay({ text: value }))
									.children(
										Array.from({ length: 31 }, (_, i) => h.option.key(String(i + 1)).attrs({ value: String(i + 1) }).children(ordinal(i + 1))),
										h.option.attrs({ value: "-1" }).children(t(h, "recurrenceEditor.last")),
									),
							),
							h.div.attrs(sx(styles.radio)).children(
								h.label.attrs(sx(styles.radioLabel)).children(radio("month", "weekday", r.monthBy === "weekday", () => RecurrenceEditorMessage.PickedMonthBy({ by: "weekday" }), `${base}-by-weekday`), t(h, "recurrenceEditor.the")),
								Select(h, { size: "sm", style: styles.select })
									.attrs({ "aria-label": t(h, "recurrenceEditor.whichWeek") })
									.disabled(r.monthBy !== "weekday")
									.value(String(r.nth))
									.on("change", ({ value }) => RecurrenceEditorMessage.PickedNth({ text: value }))
									.children(["1", "2", "3", "4", "-1"].map((n) => h.option.key(n).attrs({ value: n }).children(nthNames[n]!))),
								Select(h, { size: "sm", style: styles.select })
									.attrs({ "aria-label": t(h, "recurrenceEditor.weekday") })
									.disabled(r.monthBy !== "weekday")
									.value(String(r.nthWeekday))
									.on("change", ({ value }) => RecurrenceEditorMessage.PickedNthWeekday({ text: value }))
									.children(order(props.weekStart ?? 1).map((d) => h.option.key(String(d)).attrs({ value: String(d) }).children(weekdayName(d, locale, "long")))),
							),
							r.monthBy === "day" && r.monthDay > 28 ? h.p.attrs(sx(styles.note)).children(t(h, "recurrenceEditor.monthsWithoutAOrdinal", { ordinal: ordinal(r.monthDay) })) : null,
						),
					]
					: null,
				r.frequency === "hourly"
					? [
						label("At minute", `${base}-minute`, true),
						h.div.attrs(sx(styles.inline)).children(
							Input(h, { style: styles.number })
								.attrs({ id: `${base}-minute`, type: "number", min: "0", max: "59", inputmode: "numeric" })
								.value(String(minutesOf(r.times)[0] === undefined ? 0 : minutesOf(r.times)[0]! % 60))
								.on("input", ({ value }) => RecurrenceEditorMessage.ChangedMinute({ text: value })),
							h.span.children(t(h, "recurrenceEditor.pastTheHour")),
							zone,
						),
					]
					: [
						label("At", undefined, true),
						h.div.attrs(sx(styles.inline)).children(
							h.ul.attrs({ "aria-labelledby": `${base}-at`, ...sx(styles.times) }).children(
								r.times.map((time, i) =>
									h.li.key(`t${i}`).attrs(sx(styles.timeItem)).children(
										Input(h, { style: styles.time })
											.attrs({ type: "time", "aria-label": r.times.length === 1 ? t(h, "recurrenceEditor.time") : t(h, "recurrenceEditor.timeN", { n: i + 1 }) })
											.value(time)
											.on("change", ({ value }) => RecurrenceEditorMessage.ChangedTime({ index: i, value })),
										r.times.length > 1
											? h.button.attrs({ type: "button", "aria-label": t(h, "recurrenceEditor.removeTimeN", { n: i + 1 }), title: t(h, "recurrenceEditor.remove"), ...sx(styles.icon) }).on("click", RecurrenceEditorMessage.ClickedRemoveTime({ index: i })).children(removeIcon)
											: null,
									)),
							),
							r.times.length < 6 ? h.button.attrs({ type: "button", ...sx(styles.add) }).on("click", RecurrenceEditorMessage.ClickedAddTime()).children(t(h, "recurrenceEditor.addTime")) : null,
							zone,
						),
					],
				label("Starts", `${base}-starts`, true),
				h.div.attrs(sx(styles.inline)).children(
					Input(h, { style: styles.date }).attrs({ id: `${base}-starts`, type: "date" }).value(r.starts).on("change", ({ value }) => RecurrenceEditorMessage.ChangedStarts({ value })),
				),
				label("Ends", undefined, true),
				h.div.attrs({ role: "radiogroup", "aria-labelledby": `${base}-ends`, ...sx(styles.stack) }).children(
					h.div.attrs(sx(styles.radio)).children(
						h.label.attrs(sx(styles.radioLabel)).children(radio("ends", "never", r.ends === "never", () => RecurrenceEditorMessage.PickedEnds({ ends: "never" }), `${base}-never`), t(h, "recurrenceEditor.never")),
					),
					h.div.attrs(sx(styles.radio)).children(
						h.label.attrs(sx(styles.radioLabel)).children(radio("ends", "on", r.ends === "on", () => RecurrenceEditorMessage.PickedEnds({ ends: "on" }), `${base}-on-date`), t(h, "recurrenceEditor.on")),
						Input(h, { size: "sm", style: styles.date })
							.attrs({ type: "date", "aria-label": t(h, "recurrenceEditor.lastDay"), min: r.starts })
							.disabled(r.ends !== "on")
							.value(r.until)
							.on("change", ({ value }) => RecurrenceEditorMessage.ChangedUntil({ value })),
					),
					h.div.attrs(sx(styles.radio)).children(
						h.label.attrs(sx(styles.radioLabel)).children(radio("ends", "after", r.ends === "after", () => RecurrenceEditorMessage.PickedEnds({ ends: "after" }), `${base}-after`), t(h, "recurrenceEditor.after")),
						Input(h, { size: "sm", style: styles.number })
							.attrs({ type: "number", min: "1", max: "999", inputmode: "numeric", "aria-label": t(h, "recurrenceEditor.numberOfRuns") })
							.disabled(r.ends !== "after")
							.value(String(r.count))
							.on("input", ({ value }) => RecurrenceEditorMessage.ChangedCount({ text: value })),
						h.span.children(r.count === 1 ? t(h, "recurrenceEditor.run") : t(h, "recurrenceEditor.runs")),
					),
				),
				props.cron === false
					? null
					: [
						label("Cron", `${base}-cron`, true),
						h.div.attrs(sx(styles.stack)).children(
							Input(h, { style: styles.cron })
								.attrs({
									id: `${base}-cron`,
									type: "text",
									autocomplete: "off",
									spellcheck: "false",
									placeholder: "0 9 * * 1-5",
									"aria-describedby": `${base}-cron-note`,
									"aria-invalid": model.cronProblem === null ? undefined : "true",
								})
								.value(model.cronDraft ?? cron ?? "")
								.on("input", ({ value }) => RecurrenceEditorMessage.ChangedCron({ text: value }))
								.on("blur", RecurrenceEditorMessage.LeftCron()),
							h.p.attrs({ id: `${base}-cron-note`, ...sx(model.cronProblem === null ? styles.note : styles.problem) }).children(
								model.cronProblem ?? (cron === null ? t(h, "recurrenceEditor.cronCanTSay") : t(h, "recurrenceEditor.pasteACronLine")),
							),
						),
					],
			),
			h.h4.attrs({ id: `${base}-runs`, ...sx(styles.runsHead) }).children(timeZoneOf(h, props.timeZone) === undefined ? t(h, "recurrenceEditor.nextRuns") : t(h, "recurrenceEditor.nextRunsTimezoneof", { timeZoneOf: timeZoneOf(h, props.timeZone) })),
			h.ol.attrs({ "aria-labelledby": `${base}-runs`, ...sx(styles.runs) }).children(
				runs.length === 0
					? h.li.attrs(sx(styles.none)).children(t(h, "recurrenceEditor.noMoreRuns"))
					: runs.map((run) => h.li.key(run).children(h.time.attrs({ datetime: run }).children(runText(run, locale)))),
			),
		)
	},
})
