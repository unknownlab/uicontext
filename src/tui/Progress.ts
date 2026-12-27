import type { OpenTui } from "@effect/ui-opentui"
import { percentOf } from "../domain/Progress.ts"
import { formatPercent } from "../domain/Format.ts"
import { localeRead } from "../locale/labels.ts"
import { tone } from "./tone.ts"

export { percentOf }
/** `cells` is the track width, excluding the label and the reading. */
export const track = (share: number | null, cells = 12) => {
	const width = Number.isFinite(cells) ? Math.min(4096, Math.max(1, Math.floor(cells))) : 12
	if (share === null || !Number.isFinite(share)) return "╌".repeat(width)
	const used = Math.round(Math.min(1, Math.max(0, share)) * width)
	return "█".repeat(used) + "░".repeat(width - used)
}
export const Progress = <M>(h: OpenTui.H<M>, options: {
	readonly label: string
	readonly value: number | null
	readonly min?: number
	readonly max?: number
	readonly cells?: number
	readonly valueText?: string
	readonly showValue?: boolean
}) => {
	const percent = percentOf(options.value, options.min, options.max)
	const share = percent === null ? null : percent / 100
	const words = options.valueText ?? (share === null ? "…" : formatPercent(share, 0, {}, localeRead(h)?.locale))
	return h.box.style({ height: 1, flexDirection: "row", gap: 1 }).children(
		h.text.style({ flexShrink: 1, truncate: true, wrapMode: "none" }).children(options.label),
		h.text.style({ fg: tone.accent, wrapMode: "none" }).children(track(share, options.cells)),
		options.showValue !== false && h.text.style({ flexShrink: 0 }).children(words),
	)
}
