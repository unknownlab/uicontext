import type { OpenTui } from "@effect/ui-opentui"
import { formatNumber } from "../domain/Format.ts"
import { moved, snapped } from "../Slider.core.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** A keyboard range has one decrease/increase pair per thumb. Preview until explicitly applied. */
export const sliderItems = <M>(options: {
	readonly label: string
	readonly value: number | readonly [number, number]
	readonly min?: number
	readonly max?: number
	readonly step?: number
	readonly minStepsBetween?: number
	readonly disabled?: boolean
	readonly format?: (value: number) => string
	readonly locale?: string
	readonly onMove: (value: number | readonly [number, number]) => M
	readonly commit?: { readonly label: string; readonly onPress: M }
}) => {
	const { min = 0, max = 100, step = 1 } = options
	const values = typeof options.value === "number" ? [options.value] : options.value
	const gap = Math.max(0, options.minStepsBetween ?? 0) * step
	const format = options.format ?? ((n: number) => formatNumber(n, options.locale))
	const controls = values.map((value, y) => [-1, 1].map((sign, x): Action<M> => {
		const next = moved(values, y, snapped(value + sign * step, min, max, step), gap)
		const [a = value, b = value] = next
		return { id: `${y}:${sign}`, x, y, label: `${sign < 0 ? "−" : "+"} ${format(value)}`,
			disabled: !!options.disabled || !(step > 0) || !(max > min) || next[y] === value || a < min || b > max,
			activate: () => options.onMove(values.length === 1 ? a : [a, b]) }
	}))
	const commit = options.commit && { ...options.commit, id: "apply", x: 0, y: values.length, disabled: !!options.disabled }
	return { items: [...controls.flat(), ...(commit ? [commit] : [])], commit, controls, values, min, max, label: options.label }
}

export const Slider = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof sliderItems<M>>, columns: number) => {
	const width = Math.max(1, Math.floor(columns) - 2)
	const [first = list.min, last = first] = list.values
	const position = (n: number) => list.max <= list.min ? 0 : Math.round((width - 1) * (n - list.min) / (list.max - list.min))
	const low = list.values.length === 1 ? 0 : position(first)
	const high = position(last)
	const track = Array.from({ length: width }, (_, i) => i === high || (list.values.length === 2 && i === low) ? "◆" : i >= low && i <= high ? "━" : "─").join("")
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		h.text.style({ fg: tone.fg }).children(list.label), h.text.style({ fg: tone.accent }).children(track),
		list.controls.map((pair, i) => h.box.key(String(i)).style({ flexDirection: "row" }).children(pair.map((item) =>
			h.box.key(item.id).style({ flexGrow: 1, flexBasis: 0, minWidth: 0 }).children(actionRow(h, at, item, item.label))))),
		list.commit && actionRow(h, at, list.commit, list.commit.label))
}
