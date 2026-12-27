import { Pressable } from "@effect/ui-native/kit/Pressable"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { DatePickerEvents, DatePickerProps, rulesOf, typedValue } from "../../DatePicker.core.ts"
import { addDays, addMonths, boundsOf, clampDate, dateProblem, firstDayOfWeek, formatDate, IsoDate, startOfMonth, startOfWeek, weekdayOf, weeksOf } from "../../dates/DateMath.ts"
import { DatePeriod, periodEnd } from "../../dates/Periods.ts"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { labels } from "../../locale/labels.ts"
import { withLocale } from "../../locale/defaults.ts"
import { datePickerLabels } from "../../locale/en/datePicker.ts"
import { a11yState } from "../AccessibilityState.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"
import { DesktopTrigger } from "./Overlay.ts"
import { editor, focusEditor } from "./Reveal.ts"

const { t } = labels(datePickerLabels)
const Msg = UiSchema.TaggedEnum({ Open: {}, Close: {}, Typed: { text: Schema.String }, Move: { day: IsoDate },
	Pick: { day: Schema.NullOr(IsoDate), period: DatePeriod } })
const initial = (p: DatePickerProps) => {
	const { min, max } = boundsOf(p)
	return { open: false, day: clampDate(p.value ?? p.today, min, max), text: "" }
}
const locked = (p: DatePickerProps) => p.disabled || p.readOnly

/** An in-layout calendar. Typing owns the caret until the draft is empty. Arrow keys
 * then move the highlighted day; only Enter or a press commits it. */
export const DesktopDatePicker = Native.component({
	name: "DesktopDatePicker", props: DatePickerProps, message: Msg, events: DatePickerEvents,
	model: Schema.Struct({ open: Schema.Boolean, day: IsoDate, text: Schema.String }),
	reads: { theme: themeSource, locale: localeSource, direction: directionSource },
}).make({
	init: ($) => $.props.openedFrom !== undefined && !locked($.props) ? $.set({ ...initial($.props), open: true }).run(focusEditor.make({})) : initial($.props),
	onPropsChange: (p, before) => locked(p) || p.value !== before.value ? Msg.Close() : undefined,
	update: ($, message) => {
		const p = $.props
		if (locked(p)) return initial(p)
		if (message._tag === "Open") return $.set({ ...initial(p), open: true }).run(focusEditor.make({}))
		if (message._tag === "Typed") return $.model.open && p.typing !== false ? $.evolve({ text: message.text }) : $.model
		if (message._tag === "Move") {
			const { min, max } = boundsOf(p)
			return $.evolve({ day: clampDate(message.day, min, max), text: "" }).run(focusEditor.make({}))
		}
		let next = $.set(initial(p))
		if (message._tag === "Pick") {
			const value = message.day === null ? null : periodEnd(message.day, message.period)
			if (value === null ? p.required || p.clearable === false : !$.model.open || dateProblem(value, rulesOf(p), p.locale)) return $.model
			next = next.emit(DatePickerEvents.RequestedChange({ value, period: message.period }))
		}
		return $.model.open && p.openedFrom !== undefined ? next.emit(DatePickerEvents.RequestedClose()) : next
	},
	view: (h, model) => {
		const p = withLocale(h, h.props)
		const id = p.id ?? p.name ?? "date-picker"
		const theme = themeOf(h)
		const open = !locked(p) && model.open
		const direction = readingDirection(h.reads)
		const first = p.firstDayOfWeek ?? firstDayOfWeek(p.locale)
		const month = startOfMonth(model.day)
		const period = p.period ?? "day"
		const typed = model.text.trim() ? typedValue(model.text, p) : { value: model.day, period }
		const problem = typed ? dateProblem(periodEnd(typed.value, typed.period), p, p.locale) : t(h, "datePicker.notADateYet")
		const pick = (day: string | null, kind = period) => Msg.Pick({ day, period: kind })
		const move = (day: string) => Msg.Move({ day })
		const week = startOfWeek(month, first)
		const error = p.error ?? (open && model.text ? problem : null)
		const text = p.value ? formatDate(p.value, p.locale) : t(h, "datePicker.noDate")
		const cell = { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", minHeight: theme.space.xl } as const
		const row = { flexDirection: "row", alignItems: "center" } as const
		return h.view.style({ gap: theme.space.xs }).children(
			!p.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(p.label, p.required ? " *" : ""),
			p.openedFrom === undefined && h.view.style(row).children(
				DesktopTrigger(h, { props: { id, label: text, disabled: !!locked(p), open }, onEmit: { RequestedOpen: () => Msg.Open() } }),
				!locked(p) && p.value !== null && !p.required && p.clearable !== false && DesktopButton(h, { label: t(h, "datePicker.clear"), emphasis: "ghost", onPress: pick(null) })),
			open && h.view.style({ backgroundColor: theme.color.panel, padding: theme.space.sm, gap: theme.space.xs, maxWidth: 400 }).children(
				h.view.style(row).children(
					DesktopField(h, { id: `${id}-edit`, label: p.label, value: model.text, placeholder: formatDate(model.day, p.locale),
						onChange: (text) => Msg.Typed({ text }), onSubmit: typed && !problem ? pick(typed.value, typed.period) : undefined,
						onKey: (physical) => {
							const key = inlineKey(physical, direction)
							if (key === "Escape") return Msg.Close()
							if (model.text) return
							if (key === "PageUp" || key === "PageDown") return move(addMonths(model.day, key === "PageUp" ? -1 : 1))
							if (key === "Home" || key === "End") return move(addDays(startOfWeek(model.day, first), key === "Home" ? 0 : 6))
							const by = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : key === "ArrowDown" ? 7 : key === "ArrowUp" ? -7 : 0
							if (by) return move(addDays(model.day, by))
						},
					}).ref(editor).style({ flex: 1 }),
					DesktopButton(h, { label: t(h, "datePicker.done"), emphasis: "ghost", onPress: Msg.Close() })),
				h.view.style({ ...row, flexWrap: "wrap" }).children(p.presets?.map(({ words, label }) => {
					const result = typedValue(words, p)
					return result && DesktopButton(h, { label, disabled: !!dateProblem(result.value, p, p.locale), onPress: pick(result.value, result.period) }).key(words)
				})),
				h.view.style({ ...row, justifyContent: "space-between" }).children(
					DesktopButton(h, { label: direction === "rtl" ? "›" : "‹", accessibilityLabel: t(h, "datePicker.previousMonth"), onPress: move(addMonths(model.day, -1)) }),
					h.text.style({ ...theme.type.control, color: theme.color.fg }).children(formatDate(month, p.locale, { month: "long", year: "numeric" })),
					DesktopButton(h, { label: direction === "rtl" ? "‹" : "›", accessibilityLabel: t(h, "datePicker.nextMonth"), onPress: move(addMonths(model.day, 1)) })),
				h.view.style(row).children(Array.from({ length: 7 }, (_, i) => h.view.key(String(i)).style(cell).children(
					h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(formatDate(addDays(week, i), p.locale, { weekday: "short" }))))),
				weeksOf(month, first).map((days, i) => h.view.key(String(i)).style(row).children(days.map((day, j) => {
					if (!day) return h.view.key(String(j)).style(cell)
					const disabled = !!dateProblem(periodEnd(day, period), p, p.locale)
					const selected = day === p.value
					const weekend = p.weekends && [0, 6].includes(weekdayOf(day))
					return Pressable(h, disabled ? {} : { onPress: pick(day) }).key(day).prop("role", "button").prop("testID", `${id}-${day}`)
						.prop("accessibilityLabel", formatDate(day, p.locale)).prop("accessibilityState", a11yState({ selected, disabled }))
						.style({ ...cell, cursor: disabled ? "auto" : "pointer", backgroundColor: selected ? theme.color.selected : weekend ? theme.color.hover : theme.color.panel,
							borderWidth: 1, borderColor: model.day === day ? theme.color.accent : "transparent", borderRadius: theme.corner.control })
						.children(h.text.style({ ...theme.type.control, color: disabled ? theme.color.faint : day === p.today ? theme.color.accent : theme.color.fg }).children(String(Number(day.slice(-2)))))
				}))),
			),
			p.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(p.description),
			error != null && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(error),
		)
	},
})
