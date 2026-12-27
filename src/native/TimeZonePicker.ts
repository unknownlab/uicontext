import { VirtualList } from "@effect/ui-native/kit/VirtualList"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { TimeZonePickerEvents, TimeZonePickerProps, localZoneOf, matchingZones, momentOf, optionsOf } from "../TimeZonePicker.core.ts"
import { describeZone, isTimeZone, type ZoneOption } from "../dates/DateMath.ts"
import { localeSource } from "../locale/key.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { timeZonePickerLabels } from "../locale/en/timeZonePicker.ts"
import { Button } from "./Button.ts"
import { Icon } from "./Icon.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { Sheet } from "./Sheet.ts"
import { TextField } from "./TextField.ts"
import { themeOf, themeSource, pressFeedback } from "./Theme.ts"
import { a11yState } from "./AccessibilityState.ts"

export { TimeZonePickerProps, TimeZonePickerEvents, localZoneOf } from "../TimeZonePicker.core.ts"
const { t } = labels(timeZonePickerLabels)
const Msg = UiSchema.TaggedEnum({ Open: {}, Close: {}, Search: { query: Schema.String }, Pick: { value: Schema.String } })
const closed = { open: false, query: "" }
const nameOf = (z: ZoneOption) => `${z.city}${z.region ? `, ${z.region}` : ""} · ${z.offsetLabel}`

/** Enumerate the time zones only while the sheet is visible. On small Intl builds, also accept a
 * full IANA name supported by the device even if it can't enumerate its zone database. */
export const TimeZonePicker = Native.component({
	name: "TimeZonePicker", props: TimeZonePickerProps,
	model: Schema.Struct({ open: Schema.Boolean, query: Schema.String }),
	message: Msg, events: TimeZonePickerEvents, reads: { theme: themeSource, locale: localeSource },
}).make({
	init: () => closed,
	update: {
		Open: ($) => $.props.disabled ? $.model : $.set({ open: true, query: "" }),
		Close: ($) => $.set(closed),
		Search: ($, { query }) => $.evolve({ query }),
		Pick: ($, { value }) => !$.model.open || $.props.disabled || value === $.props.value || !isTimeZone(value)
			? $.set(closed) : $.set(closed).emit(TimeZonePickerEvents.RequestedChange({ value })),
	},
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const locale = props.locale ?? localeRead(h)?.locale
		const local = localZoneOf({ localZone: props.localZone })
		const at = momentOf(props.now)
		const open = model.open && !props.disabled
		const id = props.id ?? "time-zone"
		const label = props.label
		const current = isTimeZone(props.value) ? nameOf(describeZone(props.value, at, locale)) : props.value
		const list = () => {
			const query = model.query.trim()
			const choices = optionsOf({ ...props, locale, value: isTimeZone(props.value) ? props.value : local })
			const shown = matchingZones(choices, local, query)
			if (query.includes("/") && !shown.some((z) => z.zone === query) && isTimeZone(query)) shown.unshift(describeZone(query, at, locale))
			const row = (z: ZoneOption) => {
				const checked = props.value === z.zone
				const name = nameOf(z)
				const hint = z.zone === local ? t(h, "timeZonePicker.yourTimeZone") : z.name
				return Pressable(h, { onPress: Msg.Pick({ value: z.zone }), props: pressFeedback({ backgroundColor: theme.color.hover }) })
					.key(z.zone).prop("role", "radio").prop("accessibilityState", a11yState({ checked }))
					.prop("accessibilityLabel", name).prop("accessibilityHint", hint).prop("testID", `${id}:${z.zone}`)
					.style({ minHeight: theme.density.row, paddingVertical: theme.space.sm, flexDirection: "row", alignItems: "center", gap: theme.space.md })
					.children(
						h.view.style({ flex: 1 }).children(
							h.text.style({ ...theme.type.control, color: theme.color.fg }).children(name),
							h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(hint),
						),
						checked && Icon(h, "check", { size: 18, color: theme.color.accent }),
					)
			}
			if (!shown.length) return InlineNotice(h, { text: t(h, "timeZonePicker.noTimeZoneMatches", { query }) })
			if (shown.length <= 40) return h.view.prop("role", "radiogroup").prop("accessibilityLabel", label).children(shown.map(row))
			return VirtualList(h, {
				key: `zones:${query}`, props: { keys: shown.map((z) => z.zone), itemSize: theme.density.row },
				view: (list) => list.list(h.scroll.style({ maxHeight: 340 }).prop("nestedScrollEnabled", true).keyboardShouldPersistTaps("handled").prop("role", "radiogroup").prop("accessibilityLabel", label))
					.children(list.items.map((index) => {
						const zone = shown[index]
						return zone && list.item({ index, element: row(zone) })
					})),
			})
		}
		return h.view.style({ gap: theme.space.xs }).children(
			!props.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
			Button(h, { testID: id, label: current, accessibilityLabel: `${label}: ${current}`, disabled: props.disabled, onPress: Msg.Open() }, { expanded: open }),
			props.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(props.description),
			open && Sheet(h, {
				open, title: label, preferredHeight: 500, onOpenChange: (next) => next ? undefined : Msg.Close(),
				toolbar: TextField(h, { testID: `${id}-search`, label: t(h, "timeZonePicker.findALabel", { label: label.toLowerCase() }), hideLabel: true,
					placeholder: t(h, "timeZonePicker.cityZoneOrOffset"), autoCorrect: false, autoCapitalize: "none", value: model.query, onChange: (query) => Msg.Search({ query }),
				}),
				children: list(),
			}),
		)
	},
})
