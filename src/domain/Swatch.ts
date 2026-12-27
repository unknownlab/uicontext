/** Whether a check on this color should be light: true for a dark hex color. */
export const isDark = (value: string): boolean => {
	const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(value.trim())?.[1]
	if (hex === undefined) return true
	const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex
	const channel = (offset: number) => {
		const c = parseInt(full.slice(offset, offset + 2), 16) / 255
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	}
	return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4) < 0.4
}
