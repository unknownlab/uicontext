import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { IsoTime } from "../../dates/DateMath.ts"
import { problemOf, timeChoices, timeLabel, TimePickerEvents, TimePickerProps } from "../../TimePicker.core.ts"
import { localeSource } from "../../locale/key.ts"
import { labels, localeRead } from "../../locale/labels.ts"
import { segmentFieldLabels } from "../../locale/en/segmentField.ts"
import { timePickerLabels } from "../../locale/en/timePicker.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels({ ...timePickerLabels, ...segmentFieldLabels })
const Msg = UiSchema.TaggedEnum({ Open: {}, Close: {}, Typed: { draft: Schema.String }, Pick: { value: Schema.NullOr(IsoTime) } })
const closed = { open: false, draft: "" }

/** Type an exact time or arrow through suggestions. Escape drops the draft, never the committed time. */
export const DesktopTimePicker = Native.component({
	name: "DesktopTimePicker", props: TimePickerProps, model: Schema.Struct({ open: Schema.Boolean, draft: Schema.String }),
	message: Msg, events: TimePickerEvents, reads: { theme: themeSource, locale: localeSource },
}).make({
	init: () => closed,
	onPropsChange: (p, previous) => p.disabled || p.readOnly || p.value !== previous.value ? Msg.Close() : undefined,
	update: {
		Open: ($) => $.props.disabled || $.props.readOnly ? $.model : $.evolve({ open: true }),
		Close: () => closed,
		Typed: ($, { draft }) => $.props.disabled || $.props.readOnly ? $.model : $.set({ open: true, draft }),
		Pick: ($, { value }) => {
			const p = $.props
			if (p.disabled || p.readOnly || (value === null ? p.required : !$.model.open || problemOf(p, value) !== null)) return $.model
			return value === p.value ? closed : $.set(closed).emit(TimePickerEvents.RequestedChange({ value }))
		},
	},
	view: (h, model) => {
		const p = { ...h.props, locale: h.props.locale ?? localeRead(h)?.locale }
		const theme = themeOf(h)
		const id = p.id ?? "time"
		const current = p.value === null ? p.placeholder ?? "--:--" : timeLabel(p, p.value)
		const open = model.open && !p.disabled && !p.readOnly
		const options = open ? timeChoices(p, model.draft) : undefined
		const hint = t(h, "timePicker.typeATimeLike", { value: timeLabel(p, "09:30") })
		const error = p.error ?? options?.problem
		return h.view.style({ gap: theme.space.xs }).children(
			!p.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(p.label, p.required ? " *" : ""),
			h.view.style({ flexDirection: "row", gap: theme.space.xs }).children(
				DesktopButton(h, { label: current, testID: id, accessibilityLabel: `${p.label}: ${current}`, disabled: p.disabled || p.readOnly,
					onPress: open ? Msg.Close() : Msg.Open() }, { expanded: open }),
				p.value !== null && !p.required && !p.disabled && !p.readOnly && DesktopButton(h, { label: t(h, "segmentField.clear"), emphasis: "ghost",
					accessibilityLabel: t(h, "segmentField.clearLabel", { label: p.label.toLowerCase() }), onPress: Msg.Pick({ value: null }) }),
			),
			options && Choices(h, { props: { open, items: options.slots, typed: options.typed, text: model.draft, label: p.label,
				selected: p.value ? [p.value] : [], id: `${id}-edit`, placeholder: hint, empty: hint, autoFocus: true },
				onEmit: { Open: () => Msg.Open(), Close: () => Msg.Close(), Change: ({ text }) => Msg.Typed({ draft: text }), Choose: ({ value }) => Msg.Pick({ value }) } }),
			p.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(p.description),
			error != null && h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.danger }).children(error),
		)
	},
})
