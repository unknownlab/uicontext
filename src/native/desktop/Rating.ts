import type * as Native from "@effect/ui-native/Native"
import { Rating, type RatingOptions } from "../Rating.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

/** Preview the score and its description on hover, but announce only the committed value as checked. */
export const DesktopRating = <M>(h: Native.H<M>, options: RatingOptions<M> & PointerOptions<M>) => {
	const n = Number(options.hovered)
	const preview = !options.disabled && Number.isInteger(n) && n > 0 && n <= (options.max ?? 5) ? n : options.value
	return Rating(h, options, pointerTarget(h, options), preview)
}
