import type * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import type { ChartColor, ChartDatum, ChartFormat } from "../charts/Data.ts"
import { formatValue } from "../charts/Format.ts"
import { funnelRates, seriesColor } from "../charts/Shapes.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { funnelLabels } from "../locale/en/funnel.ts"
import { a11yState } from "./AccessibilityState.ts"
import { pressFeedback, themeOf } from "./Theme.ts"

export { funnelRates }
const { t } = labels(funnelLabels)
export interface FunnelOptions<M> {
	readonly label: string
	readonly steps: ReadonlyArray<ChartDatum>
	readonly format?: ChartFormat | undefined
	readonly color?: ChartColor | undefined
	readonly selected?: string | undefined
	readonly select?: ((id: string) => M) | undefined
	readonly locale?: string | undefined
}
export const Funnel = <M>(h: Native.H<M>, options: FunnelOptions<M>) => {
	const theme = themeOf(h)
	const locale = options.locale ?? localeRead(h)?.locale
	const steps = funnelRates(options.steps)
	const read = (value: number) => formatValue(value, options.format, locale)
	const percent = (v: number) => formatValue(v, { style: "percent", digits: v > 0 && v < 0.1 ? 1 : 0 }, locale)
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label).style({ gap: theme.space.sm }).children(steps.map((step, i) => {
		const previous = steps[i - 1]
		const select = options.select
		const selected = step.id === options.selected
		const note = previous && t(h, "funnel.percentContinuedFormatvalueDropped", { percent: percent(step.fromBefore), formatValue: read(Math.max(0, previous.value - step.value)) })
		const value = previous
			? `${read(step.value)} · ${percent(step.ofFirst)}${t(h, "funnel.ofValue", { value: steps[0]?.label ?? t(h, "funnel.theFirstStep") })}`
			: read(step.value)
		const name = [step.label, value, note].filter((part) => part !== undefined).join(", ")
		const row = select ? Pressable(h, { onPress: select(step.id), props: pressFeedback({ backgroundColor: theme.color.hover }) })
			.prop("role", "button").prop("accessibilityState", a11yState({ selected })) : h.view.prop("role", "listitem")
		return row.key(step.id).prop("accessible", true).prop("accessibilityLabel", name)
			.style({ minHeight: theme.density.row, padding: theme.space.sm, gap: theme.space.xs, borderRadius: theme.corner.control, ...(selected ? { backgroundColor: theme.color.selected } : {}) })
			.children(
				h.view.style({ flexDirection: "row", gap: theme.space.md, justifyContent: "space-between" }).children(
					h.text.style({ ...theme.type.control, color: theme.color.fg, flexShrink: 1 }).children(step.label),
					h.text.style({ ...theme.type.control, color: theme.color.fg, flexShrink: 1 }).children(value),
				),
				note !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(note),
				h.view.style({ height: theme.space.sm, borderRadius: theme.corner.pill, backgroundColor: theme.color.line }).children(h.view.style({ height: "100%", borderRadius: theme.corner.pill,
					width: `${Math.min(1, Math.max(0, step.ofFirst)) * 100}%`, backgroundColor: seriesColor(options.color, 0, theme.scheme, theme.color.accent) })))
	}))
}
