import type { ChartFormat } from "./Data.ts"
import { formatValue } from "./Format.ts"

/** A gap is different from a zero. Keep the original indices, including missing periods. */
export const barHeights = (values: ReadonlyArray<number | null>): ReadonlyArray<number | null> => {
	const max = values.reduce<number>((top, v) => v === null || !Number.isFinite(v) ? top : Math.max(top, Math.abs(v)), 0)
	return values.map((v) => v === null || !Number.isFinite(v) ? null : max === 0 ? 0 : Math.abs(v) / max)
}

export const sparkBars = (options: {
	readonly label: string
	readonly values: ReadonlyArray<number | null>
	readonly format?: ChartFormat | undefined
	readonly highlight?: number | undefined
}, locale?: string) => {
	const { values, format, label } = options
	let last = -1
	let total = 0
	let largest = -Infinity
	values.forEach((value, i) => {
		if (value === null || !Number.isFinite(value)) return
		last = i
		total += value
		largest = Math.max(largest, value)
	})
	const text = last < 0 ? `${label}: no data`
		: `${label}: ${formatValue(total, format, locale)} in all, most ${formatValue(largest, format, locale)}, latest ${formatValue(values[last] ?? null, format, locale)}.`
	return { heights: barHeights(values), at: options.highlight ?? last, text }
}
