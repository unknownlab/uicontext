import type { OpenTui } from "@effect/ui-opentui"
import { bandOf, gaugeShare, type GaugeReading } from "../charts/Dials.ts"
import { formatValue } from "../charts/Format.ts"
import { localeRead } from "../locale/labels.ts"
import { track } from "./Progress.ts"
import { tone } from "./tone.ts"

export { gaugeShare, bandOf, type GaugeBand } from "../charts/Dials.ts"
export const dialTrack = (options: GaugeReading, cells: number) => {
	const fraction = (value: number) => gaugeShare(value, options.min ?? 0, options.max)
	const bar = track(Number.isFinite(options.value) ? fraction(options.value) : null, cells)
	if (options.target === undefined || !Number.isFinite(options.target)) return bar
	const at = Math.round(fraction(options.target) * (bar.length - 1))
	return `${bar.slice(0, at)}│${bar.slice(at + 1)}`
}
export const Gauge = <M>(h: OpenTui.H<M>, options: GaugeReading & { readonly cells?: number }) => {
	const band = bandOf(options.bands ?? [], options.value)
	const color = band?.tone === "good" ? tone.success : band?.tone === "danger" ? tone.danger : band?.tone === "warning" ? tone.warning : tone.accent
	const read = (value: number) => formatValue(value, options.format, options.locale ?? localeRead(h)?.locale)
	return h.box.style({ height: 1, flexDirection: "row", gap: 1 }).children(
		h.text.style({ fg: tone.fg, truncate: true, wrapMode: "none" }).children(options.label),
		h.text.style({ fg: color, wrapMode: "none" }).children(dialTrack(options, options.cells ?? 10)),
		h.text.style({ fg: tone.fg, wrapMode: "none" }).children(`${read(options.value)}${options.target === undefined ? "" : ` / ${read(options.target)}`}${band ? ` · ${band.label}` : ""}`))
}
