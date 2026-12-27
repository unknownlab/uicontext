import type { OpenTui } from "@effect/ui-opentui"
import { meterReading } from "../Meter.core.ts"
import { track } from "./Progress.ts"
import { tone } from "./tone.ts"

export { meterLevel, meterReading } from "../Meter.core.ts"
/** Threshold words are always present, even on a monochrome or narrow terminal. */
export const Meter = <M>(h: OpenTui.H<M>, options: Parameters<typeof meterReading>[1] & {
	readonly label: string
	readonly cells?: number
	readonly advice?: string
}) => {
	const reading = meterReading(h, options)
	const fg = reading.level === "critical" ? tone.danger : reading.level === "warn" ? tone.warning : tone.fg
	return h.box.style({ flexDirection: "column" }).children(
		h.text.style({ fg }).children(`${options.label}: ${reading.spoken}`),
		h.text.style({ fg, height: 1, wrapMode: "none" }).children(track(reading.share, options.cells)),
		reading.level !== "ok" && options.advice !== undefined && h.text.style({ fg }).children(options.advice),
	)
}
