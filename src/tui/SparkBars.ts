import type { OpenTui } from "@effect/ui-opentui"
import { sparkBars } from "../charts/Bars.ts"
import { tone } from "./tone.ts"

export { barHeights } from "../charts/Bars.ts"
const levels = " ▁▂▃▄▅▆▇█"
/** Two rows share a baseline when there are losses. A gap (·) is distinct from a zero (─).
 * Limit rendered periods to the available cells, without rescaling the last window. */
export const SparkBars = <M>(h: OpenTui.H<M>, options: Parameters<typeof sparkBars>[0] & {
	readonly columns: number
	readonly locale?: string
	readonly summary?: boolean
}) => {
	const { heights, at, text } = sparkBars(options, options.locale)
	const start = Math.max(0, heights.length - Math.max(1, Math.floor(options.columns)))
	const columns = heights.slice(start)
	const row = (negative: boolean) => h.box.style({ height: 1, flexDirection: "row" }).children(...columns.map((height, index) => {
		const i = start + index
		const loss = (options.values[i] ?? 0) < 0
		const value = negative !== loss ? " " : height === null ? "·" : height === 0 ? "─" : levels.charAt(Math.max(1, Math.round(height * 8)))
		return h.text.key(String(i)).style({ fg: loss ? tone.danger : i === at ? tone.accent : tone.fg }).children(value)
	}))
	return h.box.style({ flexDirection: "column" }).children(
		h.text.style({ wrapMode: "none", truncate: true }).children(options.summary ? text : options.label), row(false),
		columns.some((_, i) => (options.values[start + i] ?? 0) < 0) && row(true),
	)
}
