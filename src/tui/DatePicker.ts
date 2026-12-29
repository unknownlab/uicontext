import { type DatePickerProps, openingMonth, typedValue } from "../DatePicker.core.ts"
import { addMonths, boundsOf, dateProblem, firstDayOfWeek, formatDate, startOfMonth, weeksOf } from "../dates/DateMath.ts"
import { type DatePeriod, periodEnd } from "../dates/Periods.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { withLocale } from "../locale/defaults.ts"
import { datePickerLabels } from "../locale/en/datePicker.ts"
import { Contact, type ContactRow } from "./Contact.ts"

const { t } = labels(datePickerLabels)
export interface DateActions<M> {
	readonly month: string | null
	readonly draft: string
	readonly onMonth: (month: string) => M
	readonly onDraft: (draft: string) => M
	readonly onChange: (value: string | null, period: DatePeriod) => M
	readonly onClose?: M | undefined
}

export const dateItems = <M>(h: LabelOwner, props: DatePickerProps, actions: DateActions<M>) => {
	const p = withLocale(h, props)
	const month = actions.month ?? openingMonth(p)
	const period = p.period ?? "day"
	const disabled = !!p.disabled || !!p.readOnly
	const items: ContactRow<M>[] = []
	const push = (id: string, label: string, activate: () => M, blocked = false) => items.push({ id, label, activate, disabled: disabled || blocked, x: 0, y: items.length })
	const pick = (day: string, span: DatePeriod) => {
		const value = periodEnd(day, span)
		return { value, problem: dateProblem(value, p, p.locale), activate: () => actions.onChange(value, span) }
	}
	if (p.typing !== false) {
		const typed = typedValue(actions.draft, p)
		const result = typed && pick(typed.value, typed.period)
		const error = actions.draft.trim() ? result ? result.problem : t(h, "datePicker.notADateYet") : p.error
		items.push({ id: "typed", label: p.label, value: actions.draft, control: true, x: 0, y: 0, disabled, onChange: actions.onDraft,
			placeholder: t(h, "datePicker.typeADateLike"), error: error ?? undefined, onSubmit: !disabled && result && !result.problem ? result.activate() : undefined })
	}
	if (!p.required && p.clearable !== false && p.value !== null) push("clear", t(h, "datePicker.clear"), () => actions.onChange(null, "day"))
	for (const { words, label } of p.presets ?? []) {
		const typed = typedValue(words, p)
		if (typed) {
			const result = pick(typed.value, typed.period)
			push(`preset:${words}`, label, result.activate, !!result.problem)
		}
	}
	const { min, max } = boundsOf(p)
	const next = addMonths(month, 1)
	push("previous", t(h, "datePicker.previousMonth"), () => actions.onMonth(addMonths(month, -1)), min !== null && month <= startOfMonth(min))
	push("next", t(h, "datePicker.nextMonth"), () => actions.onMonth(next), max !== null && next > max)
	for (const day of weeksOf(month, p.firstDayOfWeek ?? firstDayOfWeek(p.locale)).flat()) {
		if (!day || startOfMonth(day) !== month) continue
		const result = pick(day, period)
		const label = formatDate(day, p.locale, { weekday: "short", day: "numeric", month: "short" })
		push(`day:${day}`, `${result.value === p.value ? "✓ " : ""}${label}${day === p.today ? ` · ${t(h, "datePicker.today")}` : ""}`, result.activate, !!result.problem)
	}
	if (actions.onClose !== undefined) items.push({ id: "close", label: t(h, "datePicker.done"), x: 0, y: items.length, onPress: actions.onClose })
	return { label: `${p.label}: ${formatDate(month, p.locale, { month: "long", year: "numeric" })}`, items,
		preview: p.error ?? p.description ?? (p.value ? formatDate(p.value, p.locale) : t(h, "datePicker.noDate")) }
}
export const DatePicker = Contact
