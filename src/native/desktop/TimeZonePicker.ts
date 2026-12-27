import * as Native from "@effect/ui-native/Native"
import { ZoneLogic, ZoneMessage as Msg, zoneMatches, zoneName, localZoneOf, momentOf } from "../../TimeZonePicker.core.ts"
import { describeZone, isTimeZone } from "../../dates/DateMath.ts"
import { labels, localeRead } from "../../locale/labels.ts"
import { timeZonePickerLabels } from "../../locale/en/timeZonePicker.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(timeZonePickerLabels)
export const DesktopTimeZonePicker = Native.component(ZoneLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const locale = props.locale ?? localeRead(h)?.locale
		const local = localZoneOf(props)
		const id = props.id ?? "time-zone"
		const label = props.label
		const current = isTimeZone(props.value) ? zoneName(describeZone(props.value, momentOf(props.now), locale)) : props.value
		const query = model.query.trim()
		const open = model.open && !props.disabled
		return h.view.style({ gap: theme.space.xs }).children(
			!props.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
			DesktopButton(h, { label: current, accessibilityLabel: `${label}: ${current}`, testID: id, disabled: props.disabled,
				onPress: open ? Msg.Close() : Msg.Open() }, { expanded: open }),
			open && Choices(h, {
				props: { id: `${id}-search`, label: t(h, "timeZonePicker.findALabel", { label: label.toLowerCase() }), open, autoFocus: true,
					text: model.query, selected: [props.value], placeholder: t(h, "timeZonePicker.cityZoneOrOffset"),
					empty: t(h, "timeZonePicker.noTimeZoneMatches", { query }), items: zoneMatches({ ...props, locale }, query).map((z) => ({
						value: z.zone, label: zoneName(z), description: z.zone === local ? t(h, "timeZonePicker.yourTimeZone") : z.name,
					})) },
				onEmit: { Open: () => Msg.Open(), Close: () => Msg.Close(), Change: ({ text }) => Msg.Search({ query: text }), Choose: ({ value }) => Msg.Pick({ value }) },
			}),
			props.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(props.description),
		)
	},
})
