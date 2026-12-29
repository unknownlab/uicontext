import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { ChartDatum, ChartFormat, ChartSeries, ChartStatus } from "../charts/Data.ts"
import { formatValue, formatDelta } from "../charts/Format.ts"
import type { WorkspaceRow } from "./WorkspaceRows.ts"
export const DashboardRange = /* @__PURE__ */ Schema.Literals(["quarter", "half", "year"])
export type DashboardRange = typeof DashboardRange.Type

export const DashboardKpi = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	value: Schema.NullOr(Schema.Number),
	format: Schema.optional(ChartFormat),
	/** the change as a fraction, against `period` */
	change: Schema.optional(Schema.Number),
	period: Schema.optional(Schema.String),
	good: Schema.optional(Schema.Literals(["up", "down", "neither"])),
	trend: Schema.optional(Schema.Array(Schema.NullOr(Schema.Number))),
})
export type DashboardKpi = typeof DashboardKpi.Type

export const DashboardProps = /* @__PURE__ */ Schema.Struct({
	title: Schema.String,
	range: DashboardRange,
	kpis: Schema.Array(DashboardKpi),
	revenue: Schema.Array(ChartSeries),
	plans: Schema.Array(ChartDatum),
	tickets: Schema.Array(ChartSeries),
	status: Schema.optional(ChartStatus),
	locale: Schema.optional(Schema.String),
})
export type DashboardProps = typeof DashboardProps.Type
export const DashboardEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedRange: { range: DashboardRange },
	RequestedRetry: {},
	/** a month on the revenue chart was clicked: open its report */
	RequestedSelectMonth: { x: Schema.Union([Schema.String, Schema.Number]) },
	/** a plan on the donut was clicked: filter customers by it */
	RequestedSelectPlan: { id: Schema.String },
})
export type DashboardEvents = typeof DashboardEvents.Type

export const ranges: ReadonlyArray<{ readonly value: DashboardRange; readonly label: string }> = [
	{ value: "quarter", label: "Quarter" },
	{ value: "half", label: "Half year" },
	{ value: "year", label: "Year" },
]

export const dashboardRows = <M>(props: DashboardProps, send: (event: DashboardEvents) => M) => {
	const rows: WorkspaceRow<M>[] = ranges.map(({ value, label }) => ({ id: `range:${value}`, label: `${value === props.range ? "✓ " : ""}${label}`, press: () => send(DashboardEvents.RequestedRange({ range: value })) }))
	if (props.status === "loading") return [...rows, { id: "loading", label: "Loading…" }]
	if (props.status === "error") rows.push({ id: "retry", label: "Retry", press: () => send(DashboardEvents.RequestedRetry()) })
	if (props.status === "refreshing") rows.push({ id: "refreshing", label: "Refreshing…" })
	for (const kpi of props.kpis) rows.push({ id: `kpi:${kpi.id}`, label: [kpi.label, formatValue(kpi.value, kpi.format, props.locale), kpi.change === undefined ? "" : formatDelta(kpi.change, undefined, props.locale), kpi.period].filter(Boolean).join(" · ") })
	for (const plan of props.plans) rows.push({ id: `plan:${plan.id}`, label: `${plan.label} · ${formatValue(plan.value, undefined, props.locale)}`, press: () => send(DashboardEvents.RequestedSelectPlan({ id: plan.id })) })
	for (const kind of ["revenue", "tickets"] as const) for (const series of props[kind]) {
		const max = series.points.reduce((n, p) => Math.max(n, Math.abs(p.y ?? 0)), 1)
		for (const [i, { x, y }] of series.points.entries()) rows.push({ id: JSON.stringify([kind, series.id, i]),
			label: `${series.label} · ${x} · ${formatValue(y, kind === "revenue" ? { style: "currency", currency: "USD" } : undefined, props.locale)} ${"▰".repeat(Math.round(Math.abs(y ?? 0) * 10 / max))}`,
			...(kind === "revenue" && y !== null ? { press: () => send(DashboardEvents.RequestedSelectMonth({ x })) } : {}) })
	}
	return rows
}
