import type * as Native from "@effect/ui-native/Native"
import { sparkBars } from "../charts/Bars.ts"
import type { ChartColor, ChartFormat } from "../charts/Data.ts"
import { seriesColor } from "../charts/Shapes.ts"
import { localeRead } from "../locale/labels.ts"
import { themeOf } from "./Theme.ts"

export { barHeights } from "../charts/Bars.ts"
export interface SparkBarsOptions {
	readonly values: ReadonlyArray<number | null>
	readonly label: string
	readonly format?: ChartFormat | undefined
	readonly color?: ChartColor | undefined
	readonly width?: number | "fill" | undefined
	readonly height?: number | undefined
	readonly highlight?: number | undefined
	readonly locale?: string | undefined
}

/** The periods stay chronological even on an RTL surface. */
export const SparkBars = <M>(h: Native.H<M>, options: SparkBarsOptions) => {
	const theme = themeOf(h)
	const color = seriesColor(options.color, 0, theme.scheme, theme.color.accent)
	const { at, text, heights } = sparkBars(options, options.locale ?? localeRead(h)?.locale)
	const width = options.width === "fill" ? "100%" : options.width ?? 96
	const height = options.height ?? 24
	const gap = typeof width === "number" && heights.length * 2 > width ? 0 : heights.length > 40 ? 1 : theme.space.xxs
	return h.view.prop("accessible", true).prop("role", "img").prop("accessibilityLabel", text)
		.style({ width, height, gap, direction: "ltr", flexDirection: "row", alignItems: "flex-end", overflow: "hidden" })
		.children(heights.map((share, i) => h.view.key(String(i)).style({
			flexGrow: 1, flexBasis: 0, height: Math.max(1, (share ?? 0) * height),
			backgroundColor: !share ? theme.color.lineStrong : (options.values[i] ?? 0) < 0 ? theme.color.danger : color,
			opacity: at === -1 || at === i || !share ? 1 : 0.4,
		})))
}
