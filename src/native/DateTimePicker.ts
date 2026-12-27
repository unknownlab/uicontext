import * as Native from "@effect/ui-native/Native"
import { DateTimePickerLogic, DateTimePickerMessage as Msg, dateTimeFields } from "../DateTimePicker.core.ts"
import { DatePicker } from "./DatePicker.ts"
import { TimePicker } from "./TimePicker.ts"
import { TimeZonePicker } from "./TimeZonePicker.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { themeOf } from "./Theme.ts"

export { DateTimePickerProps, DateTimePickerEvents, resolveDateTime } from "../DateTimePicker.core.ts"

/** Date, time and (optionally) zone share one wall-clock value and one DST resolution. */
export const DateTimePicker = Native.component(DateTimePickerLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const fields = dateTimeFields(h, props, model)
		return h.view.prop("testID", fields.id).prop("accessibilityLabel", props.label).style({ gap: theme.space.md }).children(
			!props.hideLabel && h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(props.label),
			DatePicker(h, { key: "date", props: fields.date, onEmit: {
				RequestedClose: () => undefined, RequestedChange: ({ value }) => Msg.PickedDate({ value }),
			} }),
			TimePicker(h, { key: "time", props: fields.time, onEmit: { RequestedChange: ({ value }) => Msg.PickedTime({ value }) } }),
			props.zonePicker && TimeZonePicker(h, { key: "zone", props: fields.zone, onEmit: { RequestedChange: ({ value }) => Msg.PickedZone({ value }) } }),
			fields.notes.map(({ text, warn }, i) => InlineNotice(h, { text, tone: warn ? "warning" : "neutral" }).key(String(i))),
		)
	},
})
