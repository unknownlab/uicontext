/** Where a value sits between `min` and `max`, 0 to 100, or null when it's unknown. */
export const percentOf = (value: number | null, min = 0, max = 100): number | null =>
	value === null || !Number.isFinite(value) ? null : !(max > min) ? 0 : Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))
