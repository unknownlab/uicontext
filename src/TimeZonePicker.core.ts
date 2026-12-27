import { UiSchema } from "effect/ui"
import { Schema } from "effect"
import { describeZone, describeZones, instantMillis, isTimeZone, searchZones, TimeZoneId, type ZoneOption } from "./dates/DateMath.ts"

export const TimeZonePickerProps = /* @__PURE__ */ Schema.Struct({
	/** the zone, as an IANA name such as Europe/Berlin */
	value: TimeZoneId,
	/** the app's current instant (ISO), for each zone's offset and name: they change with daylight saving */
	now: Schema.String,
	/** the reader's own zone, listed first; the browser's when left out (pass it when rendering on a server) */
	localZone: Schema.optional(TimeZoneId),
	locale: Schema.optional(Schema.String),
	label: Schema.String,
	hideLabel: Schema.optional(Schema.Boolean),
	description: Schema.optional(Schema.String),
	id: Schema.optional(Schema.String),
	name: Schema.optional(Schema.String),
	disabled: Schema.optional(Schema.Boolean),
})
export type TimeZonePickerProps = typeof TimeZonePickerProps.Type

export const TimeZonePickerEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** a zone was picked: store it and pass it back as `value` */
	RequestedChange: { value: TimeZoneId },
})

/** The reader's zone, from the browser when the app doesn't say. */
export const localZoneOf = (props: { readonly localZone?: string | undefined }) => {
	if (props.localZone !== undefined && isTimeZone(props.localZone)) return props.localZone
	const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone
	return isTimeZone(zone) ? zone : "UTC"
}

export const momentOf = (now: string) => instantMillis(now) ?? 0

/** Every zone, the reader's first, as the list's items. */
export const optionsOf = (props: TimeZonePickerProps): ReadonlyArray<ZoneOption> => {
	const at = momentOf(props.now)
	const all = describeZones(at, props.locale)
	const local = localZoneOf(props)
	const own = all.find((z) => z.zone === local) ?? describeZone(local, at, props.locale)
	const picked = props.value === local || all.some((z) => z.zone === props.value) ? [] : [describeZone(props.value, at, props.locale)]
	return [own, ...picked, ...all.filter((z) => z.zone !== local)]
}

export const matchingZones = (options: ReadonlyArray<ZoneOption>, local: string, query: string) => {
	const matches = query.trim() === "" ? options : searchZones(options, query)
	return [...matches.filter((o) => o.zone === local), ...matches.filter((o) => o.zone !== local)]
}
