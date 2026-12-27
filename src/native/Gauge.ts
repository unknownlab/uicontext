import type * as Native from "@effect/ui-native/Native"
import { arc, bandOf, gaugeShare, pointAt, R, type GaugeReading, type GaugeTone } from "../charts/Dials.ts"
import { formatShort, formatValue } from "../charts/Format.ts"
import { localeRead } from "../locale/labels.ts"
import { Drawing, Shape } from "./Icon.ts"
import { themeOf } from "./Theme.ts"

export { bandOf, gaugeShare, type GaugeBand, type GaugeTone } from "../charts/Dials.ts"
export interface GaugeOptions extends GaugeReading { readonly size?: number | undefined }

export const Gauge = <M>(h: Native.H<M>, options: GaugeOptions) => {
	const t = themeOf(h)
	const size = options.size !== undefined && Number.isFinite(options.size) && options.size > 0 ? options.size : 200
	const min = options.min ?? 0
	const bands = options.bands ?? []
	const share = gaugeShare(options.value, min, options.max)
	const band = bandOf(bands, options.value)
	const ink = (tone: GaugeTone) => tone === "good" ? t.color.success : tone === "neutral" ? t.color.accent : t.color[tone]
	const color = ink(band?.tone ?? "neutral")
	const at = options.target === undefined ? 0 : gaugeShare(options.target, min, options.max)
	const locale = options.locale ?? localeRead(h)?.locale
	const read = (n: number) => formatValue(n, options.format, locale)
	const short = (n: number) => formatShort(n, options.format, locale)
	const text = `${read(options.value)} of ${read(min)} to ${read(options.max)}${band ? `, ${band.label}` : ""}${options.target === undefined ? "" : `; target ${read(options.target)}`}`
	let from = 0
	return h.view.prop("accessible", true).prop("role", "meter").prop("accessibilityLabel", options.label)
		.prop("accessibilityValue", { min, max: options.max, now: min + share * (options.max - min), text })
		.style({ alignItems: "center", width: size, maxWidth: "100%", gap: t.space.xs }).children(
			Drawing(h, { grid: { width: 100, height: 62 }, width: "fill", height: 62 }, [
				Shape(h, { d: arc(0, 1), stroke: t.color.line, strokeWidth: 10 }),
				...bands.map((b, i) => {
					const to = gaugeShare(b.upTo, min, options.max)
					const shape = to > from ? Shape(h, { key: `band:${i}`, d: arc(from, to), stroke: ink(b.tone), strokeOpacity: 0.3, strokeWidth: 10 }) : null
					from = Math.max(from, to)
					return shape
				}),
				share > 0 ? Shape(h, { d: arc(0, share), stroke: color, strokeWidth: 10 }) : null,
				options.target !== undefined ? Shape(h, { d: `M ${pointAt(at, R - 8).join(" ")} L ${pointAt(at, R + 8).join(" ")}`, stroke: t.color.fg, strokeWidth: 2 }) : null,
			]),
			h.view.style({ width: "100%", flexDirection: "row", direction: "ltr", alignItems: "baseline", justifyContent: "space-between" }).children(
				h.text.style({ ...t.type.meta, color: t.color.muted }).children(short(min)),
				h.text.style({ ...t.type.section, color: t.color.fg }).children(short(options.value)),
				h.text.style({ ...t.type.meta, color: t.color.muted }).children(short(options.max))),
			band && h.text.style({ ...t.type.control, color }).children(band.label),
			h.text.style({ ...t.type.meta, color: t.color.muted }).children(options.label),
		)
}
