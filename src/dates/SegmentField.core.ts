import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { dateProblem, daysInMonth, formatTimeOfDay, IsoDate, isIsoDate, isIsoTime, monthNames, UnavailableDates, uses12Hour } from "./DateMath.ts"
import { type Draft, editable, type FieldKind, filled, placeholder, segmentsOf, valueOf } from "./Segments.ts"

export const SegmentFieldEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the parts make a new value (null when cleared): store it and pass it back as `value` */
	Committed: { value: Schema.NullOr(Schema.String) },
	/** Alt+ArrowDown: a picker around the field opens its calendar or list */
	RequestedOpen: {},
})

/** The props both fields share. */
const shared = {
	/** the reader's locale, for the parts' order and the clock; the browser's when left out */
	locale: Schema.optional(Schema.String),
	/** the visible label, which names the field */
	label: Schema.String,
	/** keep the label for screen readers only, as in a toolbar */
	hideLabel: Schema.optional(Schema.Boolean),
	/** a hint under the field */
	description: Schema.optional(Schema.String),
	/** the app's message about the value ("Due date can't be before the start date"); it wins over the field's own */
	error: Schema.optional(Schema.NullOr(Schema.String)),
	/** the field's id, which its parts' ids start with; the label's text when left out */
	id: Schema.optional(Schema.String),
	/** submits the value under this name in a form */
	name: Schema.optional(Schema.String),
	required: Schema.optional(Schema.Boolean),
	disabled: Schema.optional(Schema.Boolean),
	/** focusable and readable, but not editable */
	readOnly: Schema.optional(Schema.Boolean),
	/** show a clear button while the field has a value; on by default */
	clearable: Schema.optional(Schema.Boolean),
	/** today, as an ISO day: where an empty part starts when stepped, and what "tomorrow" means in a paste */
	today: Schema.optional(IsoDate),
} as const

/**
 * The props of a DateField and a TimeField. A date field takes days (YYYY-MM-DD), a time field
 * times (HH:mm, 24-hour); `unavailable` is for days, `hour12` and `minuteStep` for times.
 */
export const SegmentFieldProps = /* @__PURE__ */ Schema.Struct({
	/** the day as YYYY-MM-DD, or the time as HH:mm on a 24-hour clock; null for none */
	value: Schema.NullOr(Schema.String),
	/** the first day or time allowed */
	min: Schema.optional(Schema.String),
	/** the last day or time allowed */
	max: Schema.optional(Schema.String),
	/** days that can't be picked: listed days and weekdays */
	unavailable: Schema.optional(UnavailableDates),
	/** a 12-hour clock with AM and PM; the locale's clock when left out */
	hour12: Schema.optional(Schema.Boolean),
	/** minutes the arrow keys step a time by; 1 by default */
	minuteStep: Schema.optional(Schema.Int),
	...shared,
})
export type SegmentFieldProps = typeof SegmentFieldProps.Type
export const DateFieldProps = SegmentFieldProps
export type DateFieldProps = SegmentFieldProps
export const TimeFieldProps = SegmentFieldProps
export type TimeFieldProps = SegmentFieldProps

type AnyProps = SegmentFieldProps

export const hour12Of = (kind: FieldKind, props: AnyProps) =>
	kind === "time" && (props.hour12 ?? uses12Hour(props.locale))

export const fieldPattern = (kind: FieldKind, locale: string | undefined, hour12: boolean) =>
	segmentsOf(kind, locale, hour12).map((s) => (s.kind === "literal" ? s.text : placeholder(s.kind, locale))).join("")

/** Why a full set of parts isn't a value the field may commit, or null when it is. */
export const problemOf = (kind: FieldKind, draft: Draft, props: AnyProps): string | null => {
	const hour12 = hour12Of(kind, props)
	const kinds = editable(segmentsOf(kind, props.locale, hour12))
	const count = filled(kinds, draft)
	if (count === 0) return props.required === true ? `Enter a ${kind}.` : null
	const value = valueOf(kind, draft, hour12)
	if (value === null) {
		if (kind === "date" && count === kinds.length && draft.month !== null && draft.year !== null && draft.year >= 1000) {
			const month = monthNames(props.locale)[draft.month - 1] ?? ""
			return `${month} ${draft.year} has ${daysInMonth(draft.year, draft.month)} days.`
		}
		return `Enter a full ${kind}, like ${fieldPattern(kind, props.locale, hour12)}.`
	}
	if (kind === "date") {
		return dateProblem(value, { min: isIsoDate(props.min) ? props.min : null, max: isIsoDate(props.max) ? props.max : null, unavailable: props.unavailable }, props.locale)
	}
	const min = isIsoTime(props.min) ? props.min : null
	const max = isIsoTime(props.max) ? props.max : null
	const say = (t: string) => formatTimeOfDay(t, props.locale, hour12)
	if (min !== null && max !== null && min <= max && (value < min || value > max)) return `Pick a time from ${say(min)} to ${say(max)}.`
	if (min !== null && value < min) return `Pick a time at or after ${say(min)}.`
	if (max !== null && value > max) return `Pick a time at or before ${say(max)}.`
	return null
}
