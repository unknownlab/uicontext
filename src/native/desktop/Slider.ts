import type * as Native from "@effect/ui-native/Native"
import { Slider, moved, snapped, type SliderOptions } from "../Slider.ts"
import { themeOf } from "../Theme.ts"
import { DesktopNumberInput } from "./NumberInput.ts"

/** Drag for a rough value; type or step either end for precision. The thumbs and the editors
 * obey the same step grid, including a non-zero minimum and a gap between the thumbs. */
export const DesktopSlider = <M, V extends number | readonly [number, number]>(h: Native.H<M>, options: SliderOptions<M, V>) => {
	const values: ReadonlyArray<number> = typeof options.value === "number" ? [options.value] : options.value
	const { step = 1, min = 0, max = 100, onCommit } = options
	const gap = step * (options.minStepsBetween ?? 0)
	const t = themeOf(h)
	const fields = values.map((value, i) => {
		const next = (n: number | null) => {
			const result = moved(values, i, snapped(n ?? value, min, max, step), gap)
			return (values.length === 1 ? result[0] : result) as V
		}
		const suffix = values.length === 1 ? "" : i === 0 ? " ≥" : " ≤"
		return h.view.key(String(i)).style({ flex: 1, minWidth: 0 }).children(DesktopNumberInput(h, {
			key: `${options.key ?? "slider"}:${i}`, label: options.label + suffix, testID: `${options.testID ?? "slider"}-value-${i}`, value, step, largeStep: options.largeStep,
			min: i === 1 && values[0] !== undefined ? values[0] + gap : min, max: i === 0 && values[1] !== undefined ? values[1] - gap : max,
			disabled: options.disabled, buttons: false, onChange: (n) => options.onMove(next(n)),
			onCommit: onCommit && ((n) => onCommit(next(n))),
		}))
	})
	return h.view.style({ gap: t.space.xs }).children(Slider(h, { ...options, hideLabel: true, showValue: !!options.format && options.showValue !== false }),
		h.view.style({ flexDirection: "row", gap: t.space.sm }).children(fields))
}
