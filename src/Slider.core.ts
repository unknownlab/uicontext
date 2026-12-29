/** `value` snapped to the step from `min` and held to the range. */
export const snapped = (value: number, min: number, max: number, step: number) => {
	const n = Math.round((value - min) / step) * step + min
	const digits = Math.max(0, ...[step, min].map((x) => (Number.isInteger(x) ? 0 : (String(x).split(".")[1]?.length ?? 0))))
	return Math.min(max, Math.max(min, Number(n.toFixed(digits))))
}

/** The values with thumb `index` moved to `to`, kept `gap` apart from the other thumb. */
export const moved = (values: ReadonlyArray<number>, index: number, to: number, gap: number): ReadonlyArray<number> =>
	values.length < 2 ? [to] : index === 0 ? [Math.min(to, values[1]! - gap), values[1]!] : [values[0]!, Math.max(to, values[0]! + gap)]
