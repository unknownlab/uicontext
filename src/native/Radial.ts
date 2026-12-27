import type * as Native from "@effect/ui-native/Native"
import type { ChartFormat } from "../charts/Data.ts"
import { gaugeShare, meterText, ringPath, share, type RingDatum } from "../charts/Dials.ts"
import { seriesColor } from "../charts/Shapes.ts"
import { formatShort, formatValue } from "../charts/Format.ts"
import { localeRead } from "../locale/labels.ts"
import { Drawing, Shape } from "./Icon.ts"
import { type Theme, themeOf } from "./Theme.ts"

export type { RingDatum } from "../charts/Dials.ts"
interface Display {
	readonly label: string
	readonly format?: ChartFormat | undefined
	readonly size?: number | undefined
	readonly locale?: string | undefined
}
export interface ProgressRingOptions extends Display, Omit<RingDatum, "id"> { readonly caption?: string | undefined }
export interface RadialChartOptions extends Display { readonly rings: ReadonlyArray<RingDatum> }
const sizeOf = (value: number | undefined, fallback: number) => value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback
const ink = (t: Theme, ring: RingDatum, i: number) => ring.value > ring.max ? t.color.warning : seriesColor(ring.color, i, t.scheme, t.color.accent)
const meter = (ring: RingDatum, format: ChartFormat | undefined, locale: string | undefined) => ({ min: 0, max: Math.max(0, ring.max),
	now: gaugeShare(ring.value, 0, ring.max) * Math.max(0, ring.max), text: meterText(ring, format, locale) })
const ringsOf = <M>(h: Native.H<M>, rings: ReadonlyArray<RingDatum>, size: number, width: number) => {
	const t = themeOf(h)
	return Drawing(h, { width: size, height: size, grid: 100 }, rings.flatMap((ring, i) => {
		const radius = 49 - width / 2 - i * width * 1.45
		const d = ringPath(radius)
		const length = 2 * Math.PI * radius
		const fraction = gaugeShare(ring.value, 0, ring.max)
		return [Shape(h, { key: `track:${ring.id}`, d, stroke: t.color.line, strokeWidth: width }), fraction > 0 ?
			Shape(h, { key: `ring:${ring.id}`, d, stroke: ink(t, ring, i), strokeWidth: width, dash: [length * fraction, length] }) : null]
	}))
}
export const ProgressRing = <M>(h: Native.H<M>, options: ProgressRingOptions) => {
	const t = themeOf(h)
	const locale = options.locale ?? localeRead(h)?.locale
	const size = sizeOf(options.size, 96)
	const ring = { ...options, id: "goal" }
	return h.view.prop("accessible", true).prop("role", "meter").prop("accessibilityLabel", options.label).prop("accessibilityValue", meter(ring, options.format, locale))
		.style({ width: size, height: size }).children(ringsOf(h, [ring], size, size < 64 ? 12 : 9),
			h.view.style({ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }).children(
				h.text.prop("numberOfLines", 1).style({ ...t.type.control, color: t.color.fg }).children(formatValue(share(options.value, options.max), { style: "percent", digits: 0 }, locale)),
				size >= 80 && options.caption !== undefined && h.text.prop("numberOfLines", 1).style({ ...t.type.meta, color: t.color.muted, maxWidth: "75%" }).children(options.caption)))
}
export const RadialChart = <M>(h: Native.H<M>, options: RadialChartOptions) => {
	const t = themeOf(h)
	const rings = options.rings.slice(0, 5)
	const locale = options.locale ?? localeRead(h)?.locale
	const read = (n: number) => formatShort(n, options.format, locale)
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label).style({ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: t.space.md }).children(
		ringsOf(h, rings, sizeOf(options.size, 140), Math.min(10, 34 / Math.max(rings.length, 1))),
		h.view.style({ gap: t.space.sm, flexGrow: 1 }).children(rings.map((ring, i) => h.view.key(ring.id).prop("accessible", true).prop("role", "meter")
			.prop("accessibilityLabel", ring.label).prop("accessibilityValue", meter(ring, options.format, locale))
			.style({ flexDirection: "row", alignItems: "center", gap: t.space.sm }).children(
				h.view.style({ backgroundColor: ink(t, ring, i), width: 10, height: 10, borderRadius: t.corner.pill }),
				h.text.style({ ...t.type.control, flexShrink: 1, color: t.color.fg }).children(ring.label),
				h.text.style({ ...t.type.meta, color: t.color.muted }).children(`${read(ring.value)} / ${read(ring.max)}`)))))
}
