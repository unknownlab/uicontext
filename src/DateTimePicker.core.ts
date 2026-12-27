import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"
import { localZoneOf } from "./TimeZonePicker.core.ts"
import {
	describeZone,
	formatDate,
	formatTimeOfDay,
	instantMillis,
	isoInstant,
	IsoDate,
	IsoDateTime,
	isIsoDate,
	isIsoTime,
	isTimeZone,
	isUnavailable,
	TimeZoneId,
	UnavailableDates,
	wallTime,
	zonedInstant,
	zoneCity,
} from "./dates/DateMath.ts"
import { type LabelOwner, labels } from "./locale/labels.ts"
import { withLocale } from "./locale/defaults.ts"
import { dateTimePickerLabels } from "./locale/en/dateTimePicker.ts"

const { t } = labels(dateTimePickerLabels)

export const DateTimePickerProps = /* @__PURE__ */ Schema.Struct({
	/** the wall-clock time in `timeZone`, as YYYY-MM-DDTHH:mm, or null for none */
	value: Schema.NullOr(IsoDateTime),
	/** the zone the value is in; the reader's when left out */
	timeZone: Schema.optional(TimeZoneId),
	/** the app's current instant (ISO): today, and each zone's offset, come from it */
	now: Schema.String,
	/** show the time zone menu */
	zonePicker: Schema.optional(Schema.Boolean),
	/** the reader's own zone, for the note and the zone list; the browser's when left out */
	localZone: Schema.optional(TimeZoneId),
	locale: Schema.optional(Schema.String),
	/** names the group: "Starts", "Delivery" */
	label: Schema.String,
	hideLabel: Schema.optional(Schema.Boolean),
	/** minutes between the times listed; 30 by default */
	step: Schema.optional(Schema.Int),
	hour12: Schema.optional(Schema.Boolean),
	min: Schema.optional(IsoDate),
	max: Schema.optional(IsoDate),
	unavailable: Schema.optional(UnavailableDates),
	/** the app's message about the value */
	error: Schema.optional(Schema.NullOr(Schema.String)),
	id: Schema.optional(Schema.String),
	disabled: Schema.optional(Schema.Boolean),
	readOnly: Schema.optional(Schema.Boolean),
})
export type DateTimePickerProps = typeof DateTimePickerProps.Type

const DateTimePickerModel = /* @__PURE__ */ Schema.Struct({
	/** a day or a time picked while the other is still missing */
	date: Schema.NullOr(Schema.String),
	time: Schema.NullOr(Schema.String),
	/** a time the clocks skip, and the one it became, for the note */
	moved: Schema.NullOr(Schema.Struct({ from: Schema.String, to: Schema.String })),
})

export const DateTimePickerMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PickedDate: { value: Schema.NullOr(Schema.String) },
	PickedTime: { value: Schema.NullOr(Schema.String) },
	PickedZone: { value: Schema.String },
})
type DateTimePickerMessage = typeof DateTimePickerMessage.Type

export const DateTimePickerEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/**
	 * a new day, time or zone: store `value` and `timeZone`; `instant` is the moment they name, as an
	 * ISO timestamp in UTC (null while the value is)
	 */
	RequestedChange: { value: Schema.NullOr(IsoDateTime), timeZone: TimeZoneId, instant: Schema.NullOr(Schema.String) },
})

const idOf = (props: DateTimePickerProps) => props.id ?? `when-${props.label.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-")}`
const zoneOf = (props: DateTimePickerProps) => props.timeZone ?? localZoneOf(props)

const split = (value: string | null) => (value === null ? { date: null, time: null } : { date: value.slice(0, 10), time: value.slice(11, 16) })

/** The instant a day and time name in a zone, and what happened on a night the clocks changed. */
export const resolveDateTime = (date: IsoDate, time: string, zone: TimeZoneId) => {
	const at = zonedInstant(date, time, zone)
	const wall = wallTime(at.epochMillis, zone)
	return { ...at, instant: isoInstant(at.epochMillis), wall: `${wall.date}T${wall.time}` }
}

const DateTimePickerDefinition = /* @__PURE__ */ Component.define({
	name: "DateTimePicker",
	props: DateTimePickerProps,
	model: DateTimePickerModel,
	message: DateTimePickerMessage,
	events: DateTimePickerEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const DateTimePickerLogic = DateTimePickerDefinition.logic({
	init: () => ({ date: null, time: null, moved: null }),
	update: ($, message: DateTimePickerMessage) => {
		const p = withLocale($, $.props)
		if (p.disabled || p.readOnly) return $.model
		const zone = zoneOf(p)
		const current = split(p.value)
		// A complete value supplied by the owner supersedes both unfinished halves.
		const allowed = (date: string) => isIsoDate(date) && (!p.min || date >= p.min) && (!p.max || date <= p.max) && !isUnavailable(date, p.unavailable)
		const draft = p.value === null ? $.model : current
		const emit = (date: string | null, time: string | null, timeZone: TimeZoneId) => {
			if ((date === null && time === null) || (p.value !== null && (date === null || time === null))) {
				const cleared = $.evolve({ date: null, time: null, moved: null })
				return p.value === null ? cleared : cleared.emit(DateTimePickerEvents.RequestedChange({ value: null, timeZone, instant: null }))
			}
			// The owner may have changed the limits since the first half was picked.
			if (date !== null && !allowed(date)) return $.evolve({ date: null, time, moved: null })
			if (date === null || time === null || !isIsoDate(date) || !isIsoTime(time)) return $.evolve({ date, time })
			// a time the clocks skip becomes the one that happens: the value says what will occur
			const resolved = resolveDateTime(date, time, timeZone)
			return $.evolve({ date: null, time: null, moved: resolved.gap ? { from: `${date}T${time}`, to: resolved.wall } : null }).emit(
				DateTimePickerEvents.RequestedChange({ value: resolved.wall, timeZone, instant: resolved.instant }),
			)
		}
		switch (message._tag) {
			case "PickedDate": {
				const date = message.value
				if (date !== null && !allowed(date)) return $.model
				return emit(date, draft.time, zone)
			}
			case "PickedTime":
				return message.value !== null && !isIsoTime(message.value) ? $.model : emit(draft.date, message.value, zone)
			case "PickedZone": {
				if (message.value === zone || !isTimeZone(message.value)) return $.model
				// The zone can be set before the other half. Don't discard an unfinished pick.
				if (p.value === null) return $.emit(DateTimePickerEvents.RequestedChange({ value: null, timeZone: message.value, instant: null }))
				return emit(current.date, current.time, message.value)
			}
		}
	},
})

/** One projection for all hosts, including the clock-change warning and unfinished halves. */
export const dateTimeFields = (h: LabelOwner, props: DateTimePickerProps, model: typeof DateTimePickerModel.Type) => {
	const p = withLocale(h, props)
	const id = idOf(p)
	const zone = zoneOf(p)
	const local = localZoneOf(p)
	const nowMillis = instantMillis(p.now) ?? 0
	const today = wallTime(nowMillis, zone).date
	const { date, time } = p.value === null ? model : split(p.value)
	const resolved = date !== null && time !== null && isIsoDate(date) && isIsoTime(time) ? resolveDateTime(date, time, zone) : null
	const hour12 = p.hour12
	const say = (t: string) => formatTimeOfDay(t, p.locale, hour12)
	const day = (d: string) => formatDate(d, p.locale, { weekday: "short", month: "short", day: "numeric" })
	const city = zoneCity(zone).city
	const notes: Array<{ readonly text: string; readonly warn: boolean }> = []
	if (resolved !== null && date !== null && time !== null) {
		const moved = model.moved !== null && model.moved.to === `${date}T${time}` ? model.moved.from.slice(11) : resolved.gap ? time : null
		if (moved !== null)
			notes.push({ text: t(h, "dateTimePicker.sayDoesnTHappen", { say: say(moved), day: day(date), city, say2: say(resolved.wall.slice(11)) }), warn: true })
		if (resolved.repeated) {
			const name = describeZone(zone, resolved.epochMillis, p.locale).abbreviation
			notes.push({ text: t(h, "dateTimePicker.sayHappensTwiceOn", { say: say(time), day: day(date), city, name }), warn: true })
		}
		if (zone !== local) {
			const there = wallTime(resolved.epochMillis, local)
			notes.push({ text: t(h, "dateTimePicker.thatSDaySay", { day: day(there.date), say: say(there.time), city: zoneCity(local).city }), warn: false })
		}
	}
	const shared = {
		...(p.locale === undefined ? {} : { locale: p.locale }),
		...(p.disabled === undefined ? {} : { disabled: p.disabled }),
		...(p.readOnly === undefined ? {} : { readOnly: p.readOnly }),
	}
	const missing = p.error == null && (model.date !== null) !== (model.time !== null) && p.value === null
	return {
		id,
		notes,
		date: {
			label: t(h, "dateTimePicker.date"),
			id: `${id}-date`,
			value: date !== null && isIsoDate(date) ? date : null,
			today,
			...shared,
			...(p.min === undefined ? {} : { min: p.min }),
			...(p.max === undefined ? {} : { max: p.max }),
			...(p.unavailable === undefined ? {} : { unavailable: p.unavailable }),
			...(p.error == null ? {} : { error: p.error }),
			...(missing && model.date === null ? { error: "Pick a day too." } : {}),
		},
		time: {
			label: t(h, "dateTimePicker.time"),
			id: `${id}-time`,
			// a time the clocks skip shows as the one it becomes
			value: resolved !== null && resolved.gap ? resolved.wall.slice(11) : time !== null && isIsoTime(time) ? time : null,
			step: p.step ?? 30,
			...shared,
			...(hour12 === undefined ? {} : { hour12 }),
			...(missing && model.time === null ? { error: "Pick a time too." } : {}),
		},
		zone: {
			label: t(h, "dateTimePicker.timeZone"),
			id: `${id}-zone`,
			value: zone,
			now: resolved?.instant ?? p.now,
			localZone: local,
			...(p.locale === undefined ? {} : { locale: p.locale }),
			disabled: p.disabled === true || p.readOnly === true,
		},
	}
}
