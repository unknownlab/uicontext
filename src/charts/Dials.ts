import type { ChartColor, ChartFormat } from "./Data.ts"
import { formatValue } from "./Format.ts"
import { round } from "./Scale.ts"

export type GaugeTone = "good" | "warning" | "danger" | "neutral"
export interface GaugeBand {
	/** Where the band ends; it starts where the one before ended, or at `min` */
	readonly upTo: number
	readonly tone: GaugeTone
	/** What being in it means: "OK", "Slow" */
	readonly label: string
}
export interface GaugeReading {
	readonly label: string
	readonly value: number
	readonly min?: number | undefined
	readonly max: number
	readonly format?: ChartFormat | undefined
	readonly bands?: ReadonlyArray<GaugeBand> | undefined
	readonly target?: number | undefined
	readonly locale?: string | undefined
}
export const gaugeShare = (value: number, min: number, max: number) => !Number.isFinite(value) || !Number.isFinite(max - min) || max <= min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)))
export const bandOf = (bands: ReadonlyArray<GaugeBand>, value: number): GaugeBand | undefined => Number.isFinite(value) ? bands.find((b) => value <= b.upTo) ?? bands.at(-1) : undefined

// A half dial on a 100 × 62 grid. Used by both SVG hosts; the terminal uses shares, not paths.
export const R = 40
export const pointAt = (t: number, r = R) => {
	const angle = Math.PI * (1 - t)
	return [round(50 + r * Math.cos(angle)), round(50 - r * Math.sin(angle))] as const
}
export const arc = (from: number, to: number) => {
	const [x0, y0] = pointAt(from)
	const [x1, y1] = pointAt(to)
	return `M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`
}

export interface RingDatum {
	readonly id: string
	readonly label: string
	readonly value: number
	readonly max: number
	readonly color?: ChartColor | undefined
}
export const share = (value: number, max: number) => max > 0 && Number.isFinite(value) ? value / max : 0
export const ringPath = (r: number) => `M 50 ${50 - r} A ${r} ${r} 0 1 1 49.999 ${50 - r}`
export const meterText = (datum: RingDatum, format: ChartFormat | undefined, locale: string | undefined) =>
	`${formatValue(datum.value, format, locale)} of ${formatValue(datum.max, format, locale)}, ${formatValue(share(datum.value, datum.max), { style: "percent", digits: 0 }, locale)}`
