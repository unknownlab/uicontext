import type * as Native from "@effect/ui-native/Native"
import { mix, themeOf } from "../Theme.ts"
import { dashboardGrid } from "../DashboardGrid.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopDashboardGrid = dashboardGrid(DesktopButton, 144)

/** A compact native trend. The scale is local to the series; a constant series stays flat. */
export const DesktopTrend = <M>(h: Native.H<M>, values: readonly number[], height = 48) => {
	const t = themeOf(h)
	const low = Math.min(...values)
	const high = Math.max(...values)
	const fill = mix(t.color.info, t.color.panel, 0.16)
	return h.view.prop("importantForAccessibility", "no-hide-descendants").style({ height, flexDirection: "row", alignItems: "flex-end" }).children(
		values.map((value, i) => h.view.key(String(i)).style({ flex: 1, height: high === low ? height / 2 : 5 + (height - 5) * (value - low) / (high - low),
			borderTopWidth: 2, borderColor: t.color.info, backgroundColor: fill })),
	)
}

export const DesktopMetric = <M>(h: Native.H<M>, metric: {
	readonly label: string
	readonly value: string
	readonly values: readonly number[]
	readonly comparison: string
	readonly density?: "compact" | "comfortable"
}) => {
	const t = themeOf(h)
	const compact = metric.density === "compact"
	return h.view.key(metric.label).prop("role", "group").style({ flexGrow: 1, flexBasis: compact ? 100 : 222, minWidth: 0,
		backgroundColor: t.color.panel, borderWidth: t.stroke.hairline, borderColor: t.color.line, borderRadius: t.corner.control,
		padding: compact ? t.space.sm : t.space.lg, gap: t.space.sm }).children(
		h.text.style({ ...t.type.meta, color: t.color.muted }).children(metric.label),
		h.text.style({ ...t.type.section, color: t.color.fg, fontVariant: ["tabular-nums"] }).children(metric.value),
		DesktopTrend(h, metric.values, compact ? 30 : 52),
		!compact && h.text.style({ ...t.type.meta, color: t.color.muted }).children(metric.comparison),
	)
}
