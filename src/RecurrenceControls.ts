import { describeRecurrence, nextRuns, nthNames, order, ordinal, RecurrenceEditorMessage as Msg, type RecurrenceEditorProps, runText, toCron, weekdayName } from "./RecurrenceEditor.core.ts"
import { addDays } from "./dates/DateMath.ts"
import { labels, type LabelOwner, localeRead } from "./locale/labels.ts"
import { recurrenceEditorLabels } from "./locale/en/recurrenceEditor.ts"
import { dateRangePickerLabels } from "./locale/en/dateRangePicker.ts"

const { t } = labels({ ...recurrenceEditorLabels, ...dateRangePickerLabels })
export interface RecurrenceDraft {
	readonly cronDraft: string | null
	readonly cronProblem: string | null
}
type Message = typeof Msg.Type
interface Choice {
	readonly label: string
	readonly selected: boolean
	readonly message: Message
}

/** Steps and choices always send a complete date or time, never an intermediate invalid value. */
export const scheduleControls = (h: LabelOwner, props: RecurrenceEditorProps, model: RecurrenceDraft) => {
	const r = props.value
	const locale = props.locale ?? localeRead(h)?.locale
	const groups: { id: string; label: string; choices: readonly Choice[] }[] = []
	const group = (id: string, label: string, choices: readonly Choice[]) => groups.push({ id, label, choices })
	const choice = (label: string, message: Message, selected = false) => ({ label, message, selected })
	const step = (id: string, label: string, value: number, min: number, max: number, change: (value: string) => Message) =>
		group(id, `${label}: ${value}`, [-1, 1].filter((n) => value + n >= min && value + n <= max).map((n) => choice(n > 0 ? "+1" : "−1", change(String(value + n)))))
	const day = (id: string, label: string, value: string, change: (value: string) => Message) => group(id, `${label}: ${value}`,
		[-7, -1, 1, 7].map((n) => choice(`${n > 0 ? "+" : ""}${n}`, change(addDays(value, n)))))
	group("frequency", props.label, (["hourly", "daily", "weekly", "monthly"] as const).map((frequency) =>
		choice(t(h, `recurrenceEditor.${frequency}`), Msg.PickedFrequency({ frequency }), frequency === r.frequency)))
	step("interval", t(h, "recurrenceEditor.every"), r.interval, 1, 99, (text) => Msg.ChangedInterval({ text }))
	day("start", t(h, "dateRangePicker.start"), r.starts, (value) => Msg.ChangedStarts({ value }))
	const days = order(props.weekStart ?? 1)
	if (r.frequency === "weekly") group("weekdays", t(h, "recurrenceEditor.weekday"), days.map((day) =>
		choice(weekdayName(day, locale, "short"), Msg.ToggledWeekday({ day }), r.weekdays.includes(day))))
	if (r.frequency === "monthly") {
		group("by", t(h, "recurrenceEditor.monthly"), (["day", "weekday"] as const).map((by) => choice(t(h, `recurrenceEditor.${by}`), Msg.PickedMonthBy({ by }), r.monthBy === by)))
		if (r.monthBy === "day") {
			const last = r.monthDay === -1
			group("monthDay", t(h, "recurrenceEditor.dayOfTheMonth"), [
				choice("−1", Msg.PickedMonthDay({ text: String(last ? 31 : Math.max(1, r.monthDay - 1)) })),
				choice(last ? t(h, "recurrenceEditor.lastDay") : ordinal(r.monthDay), Msg.PickedMonthDay({ text: String(r.monthDay) }), true),
				choice("+1", Msg.PickedMonthDay({ text: String(r.monthDay === 31 ? -1 : last ? 1 : r.monthDay + 1) })),
				...(!last ? [choice(t(h, "recurrenceEditor.lastDay"), Msg.PickedMonthDay({ text: "-1" }))] : [])])
		} else {
			group("nth", t(h, "recurrenceEditor.whichWeek"), [1, 2, 3, 4, -1].map((n) => choice(nthNames[String(n)] ?? ordinal(n), Msg.PickedNth({ text: String(n) }), r.nth === n)))
			group("nthDay", t(h, "recurrenceEditor.weekday"), days.map((n) => choice(weekdayName(n, locale, "short"), Msg.PickedNthWeekday({ text: String(n) }), r.nthWeekday === n)))
		}
	}
	if (r.frequency === "hourly") step("minute", t(h, "recurrenceEditor.pastTheHour"), Number(r.times[0]?.slice(3) ?? 0), 0, 59, (text) => Msg.ChangedMinute({ text }))
	else {
		r.times.forEach((value, index) => {
			const minute = Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
			const choices = [-60, -1, 1, 60].map((n) => {
				const next = (minute + n + 1440) % 1440
				const value = `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`
				return choice(`${n > 0 ? "+" : ""}${n}`, Msg.ChangedTime({ index, value }))
			})
			if (r.times.length > 1) choices.push(choice(t(h, "recurrenceEditor.remove"), Msg.ClickedRemoveTime({ index })))
			group(`time:${index}`, `${t(h, "recurrenceEditor.timeN", { n: index + 1 })}: ${value}`, choices)
		})
		if (r.times.length < 6) group("add", t(h, "recurrenceEditor.time"), [choice(t(h, "recurrenceEditor.addTime"), Msg.ClickedAddTime())])
	}
	group("end", t(h, "dateRangePicker.end"), (["never", "on", "after"] as const).map((ends) => choice(t(h, `recurrenceEditor.${ends}`), Msg.PickedEnds({ ends }), r.ends === ends)))
	if (r.ends === "after") step("count", t(h, "recurrenceEditor.numberOfRuns"), r.count, 1, 999, (text) => Msg.ChangedCount({ text }))
	if (r.ends === "on") day("until", t(h, "dateRangePicker.end"), r.until || r.starts, (value) => Msg.ChangedUntil({ value }))
	const runs = nextRuns(r, props.from, props.preview ?? 5).map((run) => runText(run, locale))
	const cron = toCron(r)
	return { groups, summary: describeRecurrence(r, locale), runs: runs.length ? runs : [t(h, "recurrenceEditor.noMoreRuns")],
		preview: props.timeZone ? t(h, "recurrenceEditor.nextRunsTimezoneof", { timeZoneOf: props.timeZone }) : t(h, "recurrenceEditor.nextRuns"),
		cron: props.cron === false ? null : { value: model.cronDraft ?? cron ?? "", error: model.cronProblem ?? undefined,
			label: cron === null ? t(h, "recurrenceEditor.cronCanTSay") : t(h, "recurrenceEditor.pasteACronLine") } }
}
