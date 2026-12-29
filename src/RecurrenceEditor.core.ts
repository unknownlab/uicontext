import { Component, UiSchema } from "effect/ui"
import { themeSource } from "./theme/key.ts"
import { localeSource } from "./locale/key.ts"
import { Schema } from "effect"
import { formatList, formatNumber } from "./domain/Format.ts"
export const Frequency = /* @__PURE__ */ Schema.Literals(["hourly", "daily", "weekly", "monthly"])
export type Frequency = typeof Frequency.Type

export const Recurrence = /* @__PURE__ */ Schema.Struct({
	frequency: Frequency,
	/** Every so many hours, days, weeks or months. */
	interval: Schema.Number,
	/** The first day it can run, "2026-03-04"; intervals count from here. */
	starts: Schema.String,
	/** "09:00", in order; hourly uses the minutes only. */
	times: Schema.Array(Schema.String),
	/** 0 is Sunday; for weekly. */
	weekdays: Schema.Array(Schema.Number),
	/** For monthly: a date ("day") or a weekday in the month ("weekday"). */
	monthBy: Schema.Literals(["day", "weekday"]),
	/** 1 to 31, or -1 for the last day. */
	monthDay: Schema.Number,
	/** 1 to 4, or -1 for the last. */
	nth: Schema.Number,
	nthWeekday: Schema.Number,
	ends: Schema.Literals(["never", "on", "after"]),
	/** The last day it can run, "2026-12-31"; when `ends` is "on". */
	until: Schema.String,
	/** How many runs in all; when `ends` is "after". */
	count: Schema.Number,
})
export type Recurrence = typeof Recurrence.Type

/** Every weekday at 9:00, from the given day. */
export const weekdayMornings = (starts: string): Recurrence => ({
	frequency: "weekly", interval: 1, starts, times: ["09:00"], weekdays: [1, 2, 3, 4, 5],
	monthBy: "day", monthDay: 1, nth: 1, nthWeekday: 1, ends: "never", until: "", count: 10,
})

const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, "0")
const parseDay = (s: string) => {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
	return m === null ? Number.NaN : Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}
const parseTime = (s: string) => {
	const m = /^(\d{1,2}):(\d{2})/.exec(s)
	return m === null ? null : { hour: Math.min(23, Number(m[1])), minute: Math.min(59, Number(m[2])) }
}
export const minutesOf = (times: ReadonlyArray<string>) =>
	[...new Set(times.map(parseTime).filter((t) => t !== null).map((t) => t.hour * 60 + t.minute))].sort((a, b) => a - b)
/** "2026-03-04T09:00" for a UTC millisecond count, which holds a wall-clock time. */
const stamp = (ms: number) => {
	const d = new Date(ms)
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()

const dayMatches = (r: Recurrence, day: number, start: number): boolean => {
	const d = new Date(day)
	const days = Math.round((day - start) / DAY)
	const every = Math.max(1, Math.floor(r.interval))
	if (r.frequency === "daily") return days % every === 0
	if (r.frequency === "weekly") {
		// weeks count from the Monday of the start's week
		const monday = start - ((new Date(start).getUTCDay() + 6) % 7) * DAY
		return r.weekdays.includes(d.getUTCDay()) && Math.floor((day - monday) / (7 * DAY)) % every === 0
	}
	if (r.frequency === "monthly") {
		const s = new Date(start)
		const months = (d.getUTCFullYear() - s.getUTCFullYear()) * 12 + d.getUTCMonth() - s.getUTCMonth()
		if (months % every !== 0) return false
		const length = daysInMonth(d.getUTCFullYear(), d.getUTCMonth())
		if (r.monthBy === "day") return r.monthDay === -1 ? d.getUTCDate() === length : d.getUTCDate() === r.monthDay
		if (d.getUTCDay() !== r.nthWeekday) return false
		return r.nth === -1 ? d.getUTCDate() + 7 > length : Math.ceil(d.getUTCDate() / 7) === r.nth
	}
	return true
}

/** The next `limit` runs at or after `from`, as "2026-03-04T09:00". Runs before `from` still count toward `count`. */
export const nextRuns = (r: Recurrence, from: string, limit = 5): ReadonlyArray<string> => {
	const start = parseDay(r.starts)
	const clock = parseTime(from.slice(11))
	const after = parseDay(from) + (clock === null ? 0 : (clock.hour * 60 + clock.minute) * 60_000)
	if (Number.isNaN(start) || Number.isNaN(after)) return []
	const until = r.ends === "on" ? parseDay(r.until) : Number.POSITIVE_INFINITY
	const count = r.ends === "after" ? Math.max(0, Math.floor(r.count)) : Number.POSITIVE_INFINITY
	const out: Array<string> = []
	let seen = 0
	if (r.frequency === "hourly") {
		const every = Math.max(1, Math.floor(r.interval)) * 3_600_000
		const first = start + ((minutesOf(r.times)[0] ?? 0) % 60) * 60_000
		// skip ahead to near `from`, counting what was passed over
		const skip = r.ends === "after" ? 0 : Math.max(0, Math.floor((after - first) / every))
		seen = skip
		for (let at = first + skip * every; out.length < limit && seen < count && at < until + DAY; at += every) {
			seen++
			if (at >= after) out.push(stamp(at))
		}
		return out
	}
	const minutes = minutesOf(r.times)
	if (minutes.length === 0) return []
	// about eleven years of days: enough for "every 12 months on the last Friday"
	for (let day = start, i = 0; i < 4_000 && out.length < limit && seen < count && day <= until; day += DAY, i++) {
		if (!dayMatches(r, day, start)) continue
		for (const m of minutes) {
			if (out.length >= limit || seen >= count) break
			seen++
			const at = day + m * 60_000
			if (at >= after) out.push(stamp(at))
		}
	}
	return out
}

export const weekdayName = (day: number, locale: string | undefined, width: "long" | "short") =>
	new Intl.DateTimeFormat(locale, { weekday: width, timeZone: "UTC" }).format(Date.UTC(2024, 0, 7 + day))
const timeText = (minutes: number, locale: string | undefined) =>
	new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, Math.floor(minutes / 60), minutes % 60))
const dayText = (day: string, locale: string | undefined) =>
	Number.isNaN(parseDay(day)) ? day : new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(parseDay(day))
export const ordinal = (n: number) => {
	const s = ["th", "st", "nd", "rd"]
	const v = n % 100
	return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}
export const nthNames: Record<string, string> = { "1": "first", "2": "second", "3": "third", "4": "fourth", "-1": "last" }

/** The rule in a sentence: "Every 2 weeks on Monday and Thursday at 9:00 AM, 10 times". */
export const describeRecurrence = (r: Recurrence, locale?: string): string => {
	const every = Math.max(1, Math.floor(r.interval))
	const unit = { hourly: "hour", daily: "day", weekly: "week", monthly: "month" }[r.frequency]
	const head = every === 1 ? `Every ${unit}` : `Every ${formatNumber(every, locale)} ${unit}s`
	const minutes = minutesOf(r.times)
	const days = [...r.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
	const on = r.frequency === "weekly"
		? days.length === 5 && !days.includes(0) && !days.includes(6) && every === 1
			? "Every weekday"
			: days.length === 7 && every === 1
			? "Every day"
			: `${head} on ${formatList(days.map((d) => weekdayName(d, locale, "long")), locale)}`
		: r.frequency === "monthly"
		? `${head} on the ${r.monthBy === "day" ? (r.monthDay === -1 ? "last day" : ordinal(r.monthDay)) : `${nthNames[String(r.nth)] ?? ordinal(r.nth)} ${weekdayName(r.nthWeekday, locale, "long")}`}`
		: head
	const at = r.frequency === "hourly"
		? ` at ${pad((minutes[0] ?? 0) % 60)} past`
		: minutes.length === 0
		? ""
		: ` at ${formatList(minutes.map((m) => timeText(m, locale)), locale)}`
	const end = r.ends === "on" ? `, until ${dayText(r.until, locale)}` : r.ends === "after" ? `, ${r.count === 1 ? "once" : `${formatNumber(r.count, locale)} times`}` : ""
	return `${on}${at}${end}`
}

/** The rule as a five-field cron line, or null when cron can't say it: every 2 weeks, the last Friday, an end. */
export const toCron = (r: Recurrence): string | null => {
	const every = Math.max(1, Math.floor(r.interval))
	if (r.ends !== "never") return null
	const minutes = minutesOf(r.times)
	if (r.frequency === "hourly") {
		const minute = (minutes[0] ?? 0) % 60
		return every === 1 ? `${minute} * * * *` : 24 % every === 0 ? `${minute} */${every} * * *` : null
	}
	if (minutes.length === 0 || every !== 1) return null
	// one minute field and one hour field: 9:00 and 17:00 fit, 9:00 and 17:30 don't
	const minute = minutes[0]! % 60
	if (minutes.some((m) => m % 60 !== minute)) return null
	const hours = minutes.map((m) => Math.floor(m / 60)).join(",")
	if (r.frequency === "daily") return `${minute} ${hours} * * *`
	if (r.frequency === "weekly") return r.weekdays.length === 0 ? null : `${minute} ${hours} * * ${compact([...r.weekdays].sort((a, b) => a - b))}`
	return r.monthBy === "day" && r.monthDay > 0 ? `${minute} ${hours} ${r.monthDay} * *` : null
}

const compact = (days: ReadonlyArray<number>) => {
	const runs: Array<string> = []
	for (let i = 0; i < days.length;) {
		let j = i
		while (j + 1 < days.length && days[j + 1] === days[j]! + 1) j++
		runs.push(j - i >= 2 ? `${days[i]}-${days[j]}` : days.slice(i, j + 1).join(","))
		i = j + 1
	}
	return runs.join(",")
}

const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
const dayNumber = (x: string) => (dayNames.includes(x) ? dayNames.indexOf(x) : /^[0-7]$/.test(x) ? Number(x) : Number.NaN)
const dayList = (field: string): ReadonlyArray<number> | null => {
	const out = new Set<number>()
	for (const part of field.toLowerCase().split(",")) {
		const ends = part.split("-").map(dayNumber)
		const a = ends[0]
		const b = ends[1] ?? a
		if (a === undefined || b === undefined || ends.length > 2 || Number.isNaN(a) || Number.isNaN(b) || b < a) return null
		for (let d = a; d <= b; d++) out.add(d % 7)
	}
	return [...out].sort((x, y) => x - y)
}

/** A cron line as a rule, or a reason it can't be one. Takes numbers, lists, ranges, `*` and `*\/n` for hours. */
export const fromCron = (line: string, base: Recurrence): { readonly rule: Recurrence } | { readonly problem: string } => {
	const f = line.trim().split(/\s+/)
	if (f.length !== 5) return { problem: "A cron line has five fields: minute, hour, day of month, month, day of week." }
	const [min, hour, dom, month, dow] = f as [string, string, string, string, string]
	if (!/^\d{1,2}$/.test(min) || Number(min) > 59) return { problem: "Give the minute as one number, 0 to 59." }
	if (month !== "*") return { problem: "Schedules for some months only aren't supported here." }
	const minute = Number(min)
	const keep = { ...base, ends: "never" as const, interval: 1 }
	if (hour === "*" || /^\*\/\d{1,2}$/.test(hour)) {
		if (dom !== "*" || dow !== "*") return { problem: "Hourly schedules run every day here." }
		const every = hour === "*" ? 1 : Number(hour.slice(2))
		return every < 1 || every > 23 ? { problem: "Every 1 to 23 hours." } : { rule: { ...keep, frequency: "hourly", interval: every, times: [`00:${pad(minute)}`] } }
	}
	const hours = hour.split(",").map(Number)
	if (hours.some((x) => !Number.isInteger(x) || x < 0 || x > 23)) return { problem: "Give hours as numbers 0 to 23, with commas between." }
	const times = hours.map((x) => `${pad(x)}:${pad(minute)}`)
	if (dom === "*" && dow === "*") return { rule: { ...keep, frequency: "daily", times } }
	if (dom === "*") {
		const days = dayList(dow)
		return days === null || days.length === 0 ? { problem: "Give days of the week as 0 to 6 or names, like 1-5 or mon,thu." } : { rule: { ...keep, frequency: "weekly", times, weekdays: days } }
	}
	if (dow === "*" && /^\d{1,2}$/.test(dom) && Number(dom) >= 1 && Number(dom) <= 31) return { rule: { ...keep, frequency: "monthly", monthBy: "day", monthDay: Number(dom), times } }
	return { problem: "Give a day of the month or days of the week, not both." }
}

export const RecurrenceEditorProps = /* @__PURE__ */ Schema.Struct({
	/** What repeats: "Weekly report". */
	label: Schema.String,
	/** The rule; the app keeps it and hears each change. */
	value: Recurrence,
	/** Now, as a wall-clock time in `timeZone`: "2026-03-04T10:30". The next runs count from here. */
	from: Schema.String,
	/** Shown beside the times: "Europe/Berlin". */
	timeZone: Schema.optional(Schema.String),
	/** Show the cron line, to read or paste; true by default. */
	cron: Schema.optional(Schema.Boolean),
	/** 1 starts the week on Monday, 0 on Sunday; 1 by default. */
	weekStart: Schema.optional(Schema.Number),
	/** How many next runs to list; 5 by default. */
	preview: Schema.optional(Schema.Number),
	/** Starts the ids inside it, unique on the page; "repeat" by default. */
	id: Schema.optional(Schema.String),
	/** For days and times; the browser's by default. */
	locale: Schema.optional(Schema.String),
})
export type RecurrenceEditorProps = typeof RecurrenceEditorProps.Type

export const RecurrenceEditorEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The rule changed. */
	RequestedChange: { value: Recurrence },
})

export const RecurrenceEditorMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PickedFrequency: { frequency: Schema.String },
	ChangedInterval: { text: Schema.String },
	ToggledWeekday: { day: Schema.Number },
	ChangedTime: { index: Schema.Number, value: Schema.String },
	ChangedMinute: { text: Schema.String },
	ClickedAddTime: {},
	ClickedRemoveTime: { index: Schema.Number },
	PickedMonthBy: { by: Schema.Literals(["day", "weekday"]) },
	PickedMonthDay: { text: Schema.String },
	PickedNth: { text: Schema.String },
	PickedNthWeekday: { text: Schema.String },
	PickedEnds: { ends: Schema.Literals(["never", "on", "after"]) },
	ChangedUntil: { value: Schema.String },
	ChangedCount: { text: Schema.String },
	ChangedStarts: { value: Schema.String },
	ChangedCron: { text: Schema.String },
	LeftCron: {},
})

const withRule = (rule: Recurrence, patch: Partial<Recurrence>) => ({ rule: { ...rule, ...patch } })

// a change from the form drops the cron being typed: the field shows the rule's own line again
const typedCron = { cronDraft: null, cronProblem: null } as const

export const order = (weekStart: number) => Array.from({ length: 7 }, (_, i) => (i + weekStart) % 7)
const whole = (text: string, min: number, max: number) => {
	const n = Math.floor(Number(text))
	return Number.isFinite(n) && text.trim() !== "" ? Math.min(max, Math.max(min, n)) : null
}
export const runText = (run: string, locale: string | undefined) =>
	new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })
		.format(Date.UTC(Number(run.slice(0, 4)), Number(run.slice(5, 7)) - 1, Number(run.slice(8, 10)), Number(run.slice(11, 13)), Number(run.slice(14, 16))))

/** A repeating schedule as a form, a sentence, the next runs and a cron line. */
const definition = /* @__PURE__ */ Component.define({
	name: "RecurrenceEditor",
	props: RecurrenceEditorProps,
	// the cron line mid-edit, null when the field shows the rule's own
	model: Schema.Struct({ cronDraft: Schema.NullOr(Schema.String), cronProblem: Schema.NullOr(Schema.String) }),
	message: RecurrenceEditorMessage,
	events: RecurrenceEditorEvents,
	reads: { locale: localeSource, theme: themeSource },
})
export const RecurrenceEditorLogic = /* @__PURE__ */ definition.logic({
	// the rule is the app's: drawn from `value`, changed only by asking
	init: () => ({ cronDraft: null, cronProblem: null }),
	update: {
		PickedFrequency: ($, { frequency }) => {
			if (!Schema.is(Frequency)(frequency)) return $.model
			const next = withRule($.props.value, { frequency, interval: 1 })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedInterval: ($, { text }) => {
			const n = whole(text, 1, 99)
			if (n === null) return $.model
			const next = withRule($.props.value, { interval: n })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ToggledWeekday: ($, { day }) => {
			const days = $.props.value.weekdays
			const has = days.includes(day)
			// the last day stays: a weekly rule needs one
			if (has && days.length === 1) return $.model
			const next = withRule($.props.value, { weekdays: has ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedTime: ($, { index, value }) => {
			if (parseTime(value) === null) return $.model
			const next = withRule($.props.value, { times: $.props.value.times.map((t, i) => (i === index ? value : t)) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedMinute: ($, { text }) => {
			const n = whole(text, 0, 59)
			if (n === null) return $.model
			const next = withRule($.props.value, { times: [`00:${pad(n)}`] })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ClickedAddTime: ($) => {
			const last = minutesOf($.props.value.times).at(-1) ?? 8 * 60
			const at = Math.min(23 * 60 + 59, last + 8 * 60)
			const next = withRule($.props.value, { times: [...$.props.value.times, `${pad(Math.floor(at / 60))}:${pad(at % 60)}`] })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ClickedRemoveTime: ($, { index }) => {
			if ($.props.value.times.length <= 1) return $.model
			const next = withRule($.props.value, { times: $.props.value.times.filter((_, i) => i !== index) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		PickedMonthBy: ($, { by }) => {
			const next = withRule($.props.value, { monthBy: by })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		PickedMonthDay: ($, { text }) => {
			const next = withRule($.props.value, { monthDay: Number(text) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		PickedNth: ($, { text }) => {
			const next = withRule($.props.value, { nth: Number(text) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		PickedNthWeekday: ($, { text }) => {
			const next = withRule($.props.value, { nthWeekday: Number(text) })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		PickedEnds: ($, { ends }) => {
			const r = $.props.value
			const next = withRule(r, { ends, until: ends === "on" && r.until === "" ? r.starts : r.until })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedUntil: ($, { value }) => {
			if (Number.isNaN(parseDay(value))) return $.model
			const next = withRule($.props.value, { until: value })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedCount: ($, { text }) => {
			const n = whole(text, 1, 999)
			if (n === null) return $.model
			const next = withRule($.props.value, { count: n })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedStarts: ($, { value }) => {
			if (Number.isNaN(parseDay(value))) return $.model
			const next = withRule($.props.value, { starts: value })
			return $.evolve(typedCron).emit(RecurrenceEditorEvents.RequestedChange({ value: next.rule }))
		},
		ChangedCron: ($, { text }) => {
			if (text.trim() === "") return $.evolve({ cronDraft: text, cronProblem: null })
			const read = fromCron(text, $.props.value)
			if ("problem" in read) return $.evolve({ cronDraft: text, cronProblem: read.problem })
			return $.evolve({ cronDraft: text, cronProblem: null }).emit(RecurrenceEditorEvents.RequestedChange({ value: read.rule }))
		},
		// leaving a line that read cleanly shows the app's rule as cron again
		LeftCron: ($) => ($.model.cronProblem === null ? $.evolve({ cronDraft: null }) : $.model),
	},
})
