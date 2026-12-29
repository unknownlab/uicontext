/** Size tracks from the measured inner pane, never from the window. A partial last row keeps
 * the same tracks. Round down so a fractional pixel cannot push the last item onto a new row. */
export const recordColumns = (width: number, gap: number, minimum: number, limit: number) => {
	const available = Number.isFinite(width) ? Math.max(0, width) : 0
	const min = Number.isFinite(minimum) ? Math.max(1, minimum) : 1
	const fit = Math.floor((available + gap) / (min + gap))
	const count = Math.max(1, Math.min(fit, Math.floor(limit) || 1))
	return { count, width: Math.floor((available - gap * (count - 1)) / count) }
}
