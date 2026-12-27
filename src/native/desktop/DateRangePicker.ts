import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { dateEntry, datePattern, dateText } from "../../DateField.core.ts"
import { DateRangePickerProps, DateRangePickerEvents, presetsOf, summaryOf } from "../../DateRangePicker.core.ts"
import { orderRange, previousPeriod } from "../../dates/DateMath.ts"
import { localeSource } from "../../locale/key.ts"
import { withLocale } from "../../locale/defaults.ts"
import { labels } from "../../locale/labels.ts"
import { dateRangePickerLabels } from "../../locale/en/dateRangePicker.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopCheckbox } from "./Checkbox.ts"
import { DesktopField } from "./TextField.ts"
import { DesktopTrigger } from "./Overlay.ts"
import { editor, focusEditor } from "./Reveal.ts"

const { t } = labels(dateRangePickerLabels)
const Msg = UiSchema.TaggedEnum({ Open: {}, Cancel: {}, Typed: { end: Schema.Boolean, text: Schema.String },
	Preset: { start: Schema.String, end: Schema.String }, Compare: { checked: Schema.Boolean }, Apply: {} })
const closed = { open: false, start: "", end: "", compare: false }
const selection = (props: DateRangePickerProps, draft: { start: string; end: string }) => {
	const rules = { ...props, value: null, required: true }
	const start = dateEntry(draft.start, rules)
	const end = dateEntry(draft.end, rules)
	const problem = start.problem ?? end.problem
	return { problem, range: !problem && start.value && end.value ? orderRange(start.value, end.value) : null }
}

/** Edit both endpoints before applying. A preset is a draft too, so comparing or cancelling
 * never sends an intermediate reporting query. */
export const DesktopDateRangePicker = Native.component({
	name: "DesktopDateRangePicker", message: Msg, props: DateRangePickerProps, events: DateRangePickerEvents,
	model: Schema.Struct({ open: Schema.Boolean, start: Schema.String, end: Schema.String, compare: Schema.Boolean }),
	reads: { theme: themeSource, locale: localeSource },
}).make({
	init: () => closed,
	onPropsChange: (p, before) => p.disabled || p.locale !== before.locale || p.value?.start !== before.value?.start || p.value?.end !== before.value?.end ? Msg.Cancel() : undefined,
	update: ($, message) => {
		const p = withLocale($, $.props)
		if (p.disabled || message._tag === "Cancel") return closed
		if (message._tag === "Open") return $.set({ open: true, start: dateText(p.value?.start ?? null, p.locale), end: dateText(p.value?.end ?? null, p.locale),
			compare: !!p.compare }).run(focusEditor.make({}))
		if (!$.model.open) return $.model
		if (message._tag === "Typed") return $.evolve(message.end ? { end: message.text } : { start: message.text })
		if (message._tag === "Compare") return $.evolve({ compare: message.checked })
		if (message._tag === "Preset") return $.evolve({ start: dateText(message.start, p.locale), end: dateText(message.end, p.locale) })
		const { range } = selection(p, $.model)
		if (!range) return $.model
		const preset = presetsOf(p).find(({ range: r }) => r.start === range.start && r.end === range.end)?.id ?? null
		return $.set(closed).emit(DateRangePickerEvents.RequestedChange({ value: range, preset, compare: $.model.compare ? previousPeriod(range) : null }))
	},
	view: (h, model) => {
		const p = withLocale(h, h.props)
		const theme = themeOf(h)
		const id = p.id ?? "period"
		const summary = summaryOf(p)
		const { range, problem } = selection(p, model)
		const error = p.error ?? (model.open && model.start && model.end ? problem : null)
		const field = (end: boolean) => DesktopField(h, { id: `${id}-${end ? "end" : "start"}`, label: t(h, end ? "dateRangePicker.end" : "dateRangePicker.start"),
			value: end ? model.end : model.start, placeholder: datePattern(p.locale), onChange: (text) => Msg.Typed({ text, end }),
			onSubmit: range ? Msg.Apply() : undefined, onKey: (key) => key === "Escape" ? Msg.Cancel() : undefined }).style({ flex: 1, minWidth: 0 })
		const row = { flexDirection: "row", gap: theme.space.xs, flexWrap: "wrap" } as const
		return h.view.style({ gap: theme.space.sm }).children(
			!p.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(p.label),
			DesktopTrigger(h, { props: { id, label: summary?.primary ?? p.placeholder ?? t(h, "dateRangePicker.pickAPeriod"), disabled: p.disabled, open: model.open }, onEmit: { RequestedOpen: () => Msg.Open() } }),
			!!summary?.secondary && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(summary.secondary),
			model.open && h.view.style({ gap: theme.space.sm }).children(
				h.view.style(row).children(presetsOf(p).map(({ label, id, range }) => DesktopButton(h, { label, onPress: Msg.Preset(range), disabled: !selection(p, range).range }).key(id))),
				h.view.style(row).children(field(false).ref(editor), field(true)),
				p.offerCompare && DesktopCheckbox(h, { label: t(h, "dateRangePicker.compareWithThePeriod"), checked: model.compare, onToggle: (checked) => Msg.Compare({ checked }) }),
				h.view.style(row).children(DesktopButton(h, { label: t(h, "dateRangePicker.cancel"), onPress: Msg.Cancel() }),
					DesktopButton(h, { label: t(h, "dateRangePicker.apply"), tone: "primary", disabled: !range, onPress: Msg.Apply() })),
			),
			p.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(p.description),
			error != null && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(error),
		)
	},
})
