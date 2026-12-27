import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"

export const NotificationChannel = /* @__PURE__ */ Schema.Struct({ id: Schema.String, label: Schema.String })
export const NotificationEvent = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	description: Schema.optional(Schema.String),
	/** channels the person can't change here, with the reason shown under the row */
	locked: Schema.optional(Schema.Struct({ channels: Schema.Array(Schema.String), reason: Schema.String })),
})
export const NotificationGroup = /* @__PURE__ */ Schema.Struct({ title: Schema.String, events: Schema.Array(NotificationEvent) })

export const NotificationSettingsProps = /* @__PURE__ */ Schema.Struct({
	/** 2 when the block is part of a page with its own `h1`, such as one Settings page holding several */
	headingLevel: Schema.optional(Schema.Literals([1, 2])),
	channels: Schema.Array(NotificationChannel),
	groups: Schema.Array(NotificationGroup),
	/** which channels are on, as `event:channel` keys */
	on: Schema.Array(Schema.String),
	digest: Schema.String,
	digestOptions: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
	/** why the last change didn't apply */
	error: Schema.optional(Schema.NullOr(Schema.String)),
})
export type NotificationSettingsProps = typeof NotificationSettingsProps.Type

export const NotificationSettingsMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ToggledCell: { event: Schema.String, channel: Schema.String, on: Schema.Boolean },
	ToggledColumn: { channel: Schema.String, on: Schema.Boolean },
	PickedDigest: { digest: Schema.String },
})

export const NotificationSettingsEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** turn these `event:channel` pairs on or off */
	RequestedChange: { keys: Schema.Array(Schema.String), on: Schema.Boolean },
	RequestedDigest: { digest: Schema.String },
})

export const cellKey = (event: string, channel: string) => `${event}:${channel}`
export const lockedOf = (event: typeof NotificationEvent.Type, channel: string) => event.locked?.channels.includes(channel) === true

export const channelState = (props: NotificationSettingsProps, channel: string) => {
	const events = props.groups.flatMap((group) => group.events)
	const keys = props.channels.some((c) => c.id === channel)
		? events.filter((event) => !lockedOf(event, channel)).map((event) => cellKey(event.id, channel)) : []
	const active = new Set(props.on)
	const count = keys.filter((key) => active.has(key)).length
	return { keys, all: count > 0 && count === keys.length, mixed: count > 0 && count < keys.length }
}

export const emailEnabled = (props: NotificationSettingsProps) => props.channels.some((channel) => channel.id === "email") &&
	props.groups.some((group) => group.events.some((event) => props.on.includes(cellKey(event.id, "email"))))

const definition = /* @__PURE__ */ Component.define({
	name: "NotificationSettings",
	props: NotificationSettingsProps,
	model: Schema.Null,
	message: NotificationSettingsMessage,
	events: NotificationSettingsEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const NotificationSettingsLogic = definition.logic({
	init: () => null,
	update: {
		ToggledCell: ($, { event, channel, on }) => {
			const key = cellKey(event, channel)
			return channelState($.props, channel).keys.includes(key) ? $.emit(NotificationSettingsEvents.RequestedChange({ keys: [key], on })) : $.model
		},
		ToggledColumn: ($, { channel, on }) => {
			const { keys } = channelState($.props, channel)
			return keys.length ? $.emit(NotificationSettingsEvents.RequestedChange({ keys, on })) : $.model
		},
		PickedDigest: ($, { digest }) => emailEnabled($.props) && $.props.digestOptions.some((option) => option.value === digest)
			? $.emit(NotificationSettingsEvents.RequestedDigest({ digest })) : $.model,
	},
})
