import { DateRangePickerEvents, type DateRangePickerProps, presetsOf, summaryOf } from "../DateRangePicker.core.ts"
import { dateEntry, dateText } from "../DateField.core.ts"
import { orderRange, previousPeriod } from "../dates/DateMath.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { withLocale } from "../locale/defaults.ts"
import { dateRangePickerLabels } from "../locale/en/dateRangePicker.ts"
import { Contact, type ContactRow } from "./Contact.ts"

const { t } = labels(dateRangePickerLabels)
export interface RangeDraft {
	readonly start: string
	readonly end: string
	readonly compare: boolean
}
export const rangeDraft = (props: DateRangePickerProps): RangeDraft => ({ start: dateText(props.value?.start ?? null, props.locale),
	end: dateText(props.value?.end ?? null, props.locale), compare: !!props.compare })

export const rangeItems = <M>(h: LabelOwner, props: DateRangePickerProps, draft: RangeDraft, edit: (draft: RangeDraft) => M,
	apply: (event: typeof DateRangePickerEvents.Type) => M, cancel: M) => {
	const p = withLocale(h, props)
	const rules = { ...p, value: null, required: true }
	const start = dateEntry(draft.start, rules)
	const end = dateEntry(draft.end, rules)
	const range = start.value && end.value && !start.problem && !end.problem ? orderRange(start.value, end.value) : null
	const presets = presetsOf(p)
	const disabled = !!p.disabled
	const items: ContactRow<M>[] = []
	for (const id of ["start", "end"] as const) items.push({ id, label: t(h, `dateRangePicker.${id}`), control: true, x: 0, y: items.length,
		value: draft[id], disabled, onChange: (text: string) => edit({ ...draft, [id]: text }), error: (id === "start" ? start : end).problem ?? undefined })
	for (const preset of presets) items.push({ id: `preset:${preset.id}`, x: 0, y: items.length, label: preset.label, disabled,
		activate: () => edit({ ...draft, start: dateText(preset.range.start, p.locale), end: dateText(preset.range.end, p.locale) }) })
	if (p.offerCompare) items.push({ id: "compare", x: 0, y: items.length, label: `${draft.compare ? "✓" : "○"} ${t(h, "dateRangePicker.compareWithThePeriod")}`,
		disabled, activate: () => edit({ ...draft, compare: !draft.compare }) })
	const preset = presets.find((p) => p.range.start === range?.start && p.range.end === range.end)?.id ?? null
	items.push({ id: "apply", label: t(h, "dateRangePicker.apply"), x: 0, y: items.length, disabled: disabled || !range,
		...(range ? { activate: () => apply(DateRangePickerEvents.RequestedChange({ value: range, preset, compare: draft.compare ? previousPeriod(range) : null })) } : {}) })
	items.push({ id: "cancel", label: t(h, "dateRangePicker.cancel"), x: 0, y: items.length, onPress: cancel })
	const summary = summaryOf(p)
	return { label: p.label, items, preview: p.error ?? (summary ? [summary.primary, summary.secondary].filter(Boolean).join(" · ") : p.placeholder ?? p.description ?? "") }
}
export const DateRangePicker = Contact
