import * as Native from "@effect/ui-native/Native"
import { DateTimePickerLogic, DateTimePickerMessage as Msg, dateTimeFields } from "../../DateTimePicker.core.ts"
import { InlineNotice } from "../InlineNotice.ts"
import { themeOf } from "../Theme.ts"
import { DesktopDatePicker } from "./DatePicker.ts"
import { DesktopTimePicker } from "./TimePicker.ts"
import { DesktopTimeZonePicker } from "./TimeZonePicker.ts"

/** Let the fields wrap as their pane narrows. Keep the same children and wall-clock draft. */
export const DesktopDateTimePicker = Native.component(DateTimePickerLogic).make({
	view: (h, model) => {
		const theme = themeOf(h)
		const p = h.props
		const fields = dateTimeFields(h, p, model)
		const column = { flexGrow: 1, flexShrink: 1, flexBasis: 240, minWidth: 0 } as const
		return h.view.prop("testID", fields.id).prop("accessibilityLabel", p.label).style({ gap: theme.space.sm }).children(
			!p.hideLabel && h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(p.label),
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm }).children(
				h.view.style(column).children(DesktopDatePicker(h, { props: fields.date, onEmit: {
					RequestedClose: () => undefined, RequestedChange: ({ value }) => Msg.PickedDate({ value }),
				} })),
				h.view.style(column).children(DesktopTimePicker(h, { props: fields.time, onEmit: { RequestedChange: ({ value }) => Msg.PickedTime({ value }) } })),
				p.zonePicker && h.view.style(column).children(DesktopTimeZonePicker(h, { props: fields.zone, onEmit: { RequestedChange: ({ value }) => Msg.PickedZone({ value }) } })),
			),
			fields.notes.map(({ text, warn }, i) => InlineNotice(h, { text, tone: warn ? "warning" : "neutral" }).key(String(i))),
		)
	},
})
